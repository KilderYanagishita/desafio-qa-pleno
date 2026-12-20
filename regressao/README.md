# Suíte de regressão

## Como rodar

Na pasta do projeto, com Node 18 ou superior e o Google Chrome instalado:

```powershell
cd regressao
npm install
npm test
```

`npm test` é o comando único. Ele roda a v1 e a v2. Nesta máquina, os testes de tela usam o Chrome já instalado (`channel: 'chrome'`), porque o download do Chromium do Playwright não concluiu. No GitHub Actions, `CI` está definido e a suíte usa o Chromium instalado pelo Playwright.

O workflow `.github/workflows/regressao.yml` roda essa suíte a cada push. Na v1, o esperado é tudo verde. Na v2, os testes `[bug-00N]` aparecem como falha esperada. Se um bug for corrigido e o teste passar, ou se um fluxo de sucesso quebrar, o pipeline falha.

## Pré-condições

A suíte sobe `node ../server.js v1` e `node ../server.js v2` se as portas estiverem livres. Se a v1 e a v2 já estiverem no ar, ela reaproveita esses processos. Nesse caso os dois precisam ter sido iniciados com `HOJE=2026-11-18`.

| Versão | Site | ERP |
|---|---|---|
| v1 | `http://localhost:3001` | `http://localhost:4001` |
| v2 | `http://localhost:3002` | `http://localhost:4002` |

Cada teste chama `POST /_reset` antes de começar. Isso zera pedidos, a caixa do ERP e o cache de preço. Os testes rodam um de cada vez (`workers: 1`), porque o cache da v2 é compartilhado pelo processo.

Os elementos da tela ficam em `elementos.js`. Os testes de interface leem os seletores dali.

## Ferramenta escolhida e por quê

Playwright, a mesma ferramenta do time. Cobre a tela e a API no mesmo comando, e o `test.fail()` permite deixar o bug vermelho na v2 sem esconder o resultado esperado.

## Cenários cobertos

| # | Cenário | Camada | O que protege | v1 esperado | v2 esperado |
|---|---|---|---|---|---|
| 1 | Resumo L01, betoneira, quinzenal, com proteção, total 692,23 | API | Exemplo conferido do README | passa | passa |
| 2 | Pedido semanal da L01 chega ao ERP como `SEMANAL` | API e integração | Pedido aceito e `idPreLocacao` gravado | passa | passa |
| 3 | Pedido quinzenal chega como `QUINZENAL` e `recebida` | integração | Contrato do ERP | passa | falha esperada, bug 002 |
| 4 | Se o ERP recusa, o site não marca `enviado_loja` | API e integração | README: nunca confirmar pedido que a loja não recebeu | passa | falha esperada, bug 001 |
| 5 | Preço da L01 depois de consultar a L03 | API | Preço da loja escolhida | passa | falha esperada, bug 003 |
| 6 | Período sem preço na L01 não é oferecido | API | README | passa | falha esperada, bug 004 |
| 7 | Datas com `HOJE=2026-11-18` | API | 20/11 é feriado | passa | falha esperada, bug 007 |
| 8 | Estoque zero da lavadora na L02 | API | Estoque é da loja | passa | passa |
| 9 | Entrega normal na L01, total 394,60, ERP recebe taxa 35 | API e integração | Critérios de aceite 2 e 5 | pulado | passa |
| 10 | L03 não oferece entrega | API | Critério de aceite 4 | pulado | falha esperada, bug 005 |
| 11 | Locação Protegida da entrega não inclui o frete | API | README | pulado | falha esperada, bug 006 |
| 12 | Checkout de retirada na tela, L01, semanal | UI e integração | Fluxo de maior risco de retirada | passa | passa |
| 13 | Tela não diz que enviou quinzenal recusado | UI e integração | Confirmação falsa | passa | falha esperada, bug 001 |
| 14 | Entrega na tela, frete 35,00 e total 394,60 | UI | Critério de aceite 2 | pulado | passa |
| 15 | Tela da L03 sem "Receber no endereço" | UI | Critério de aceite 4 | pulado | falha esperada, bug 005 |

## Testes que falham de propósito

Os testes cujo nome começa com `[bug-00N]` cobram o comportamento do README ou da SPEC. Na v1 eles passam. Na v2, `falhaEsperadaNaV2` em `tests/apoio.js` chama `test.fail()`. O Playwright mostra `x`, registra a falha como esperada e o comando termina com sucesso enquanto o bug existir.

Se a v2 for corrigida e um desses testes passar, o Playwright reprova a execução: a falha esperada deixou de acontecer.

O esperado não foi ajustado ao comportamento atual. O teste continua exigindo `QUINZENAL`, `falha_integracao`, o preço da L01, período sem preço oculto, L03 sem entrega, proteção só sobre o equipamento e a janela sem 20/11.

## Como a suíte compara v1 e v2

Há dois projetos Playwright, `v1` e `v2`. Os casos de retirada e catálogo rodam nos dois. Os casos de entrega rodam só na v2, porque a v1 não tem essa modalidade.

Os valores esperados são fixos e vêm do README e da SPEC: 692,23; 359,60; 394,60; 35,96; 430,56; datas 19, 23, 24 e 25/11/2026. O teste do cache compara o preço da v2 com o preço da v1 da mesma loja, porque a regra é "o preço é o da loja escolhida".

## O que esta suíte NÃO cobre

- Os outros feriados da tabela e o ano de 2027. Cada data exige outro `HOJE`.
- Pedido fechado com os 7 períodos que a v2 inventou. O catálogo já está coberto; o envio desses valores ao ERP não foi automatizado.
- O clique real em "Salvar endereço". O botão está dentro do formulário e envia o passo antes do frete. O teste de sucesso da entrega altera o botão para `type="button"` só para conseguir escolher o frete e conferir o total da SPEC. Esse atalho não corrige a tela.
- Carga, desempenho e expiração do cache depois de 10 minutos.

## Saída esperada

Execução de 20/12/2026, com as duas versões em `HOJE=2026-11-18`:

```
Running 30 tests using 1 worker
  ok  [v1] resumo do exemplo do README ... total 692,23
  ok  [v1] pedido semanal da L01 chega ao ERP como SEMANAL e recebida
  ok  [v1] [bug-002] pedido quinzenal chega ao ERP como QUINZENAL e recebida
  ok  [v1] [bug-001] se o ERP recusa, o site não marca o pedido como enviado
  ok  [v1] [bug-003] preço da L01 continua o da L01 depois de consultar a L03
  ok  [v1] [bug-004] período sem preço na L01 não é oferecido
  ok  [v1] [bug-007] 20/11/2026 não entra nas datas e a janela termina em 25/11
  ok  [v1] estoque da L02 é o da própria loja
  -   [v1] testes de entrega (só existem na v2)
  ok  [v1] checkout de retirada na L01 confirma o pedido e o ERP recebe
  ok  [v1] [bug-001] a tela não diz que enviou um pedido quinzenal que o ERP recusou
  ok  [v2] resumo do exemplo do README ... total 692,23
  ok  [v2] pedido semanal da L01 chega ao ERP como SEMANAL e recebida
  x   [v2] [bug-002] pedido quinzenal chega ao ERP como QUINZENAL e recebida
  x   [v2] [bug-001] se o ERP recusa, o site não marca o pedido como enviado
  x   [v2] [bug-003] preço da L01 continua o da L01 depois de consultar a L03
  x   [v2] [bug-004] período sem preço na L01 não é oferecido
  x   [v2] [bug-007] 20/11/2026 não entra nas datas e a janela termina em 25/11
  ok  [v2] estoque da L02 é o da própria loja
  ok  [v2] L01, entrega normal, sem proteção: total 394,60 e ERP recebe taxa 35
  x   [v2] [bug-005] L03 não oferece entrega
  x   [v2] [bug-006] Locação Protegida da entrega não inclui o frete
  ok  [v2] checkout de retirada na L01 confirma o pedido e o ERP recebe
  x   [v2] [bug-001] a tela não diz que enviou um pedido quinzenal que o ERP recusou
  ok  [v2] entrega na L01 mostra o frete de 35,00 e o total 394,60
  x   [v2] [bug-005] na L03 a tela não oferece receber no endereço

  5 skipped
  25 passed (23.0s)
```

O `x` é falha esperada. O comando terminou com código 0. Na v1, tudo o que se aplica passou de verdade.
