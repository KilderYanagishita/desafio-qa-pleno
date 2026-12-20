# Revisão da suíte gerada por IA

## Veredito

Não dá para confiar nessa suíte para decidir o release, e eu não aprovaria o MR como está. Ela fica verde sem conferir preço por loja, sem olhar se o ERP aceitou o pedido e sem o caso quinzenal, que na v2 é recusado. O "tudo verde" do colega não prova que a v2 pode subir.

## O que a suíte diz que garante × o que garante de fato

| Teste / arquivo | O que diz que garante | O que garante de fato | Problema |
|---|---|---|---|
| `catalogo.spec.ts` | Preços corretos por loja | Que existe algum card com "R$" e que o 8º botão da L02 está desabilitado | Não lê preço, loja nem código do equipamento |
| `checkout-retirada.spec.ts` | Fluxo completo de retirada | Que a página chegou a ter um `#confirmacao` e um `h1` | `toBeTruthy()` no locator passa mesmo se a confirmação não apareceu |
| `checkout-entrega.spec.ts` | Entrega com frete calculado | Que salvar o endereço leva ao resumo e que a tela diz "enviado para a loja" | Aceita o avanço sem escolher frete e não confere o valor nem o ERP |
| `api.spec.ts` criação | Pedido com valor correto | Que o total do pedido é igual ao total do resumo da mesma v2 | Se a v2 calcula errado nos dois, o teste passa |
| `api.spec.ts` consulta | Pedido criado pode ser lido | Que `GET` responde ok | Não confere o corpo |
| `api.spec.ts` quinzenal | Pedido quinzenal chega ao ERP | Nada: o teste está `skip` | O caso que falha na v2 foi desligado como "flaky" |
| `api.spec.ts` integração | ERP recebe as pré-locações | Que a rota do ERP responde 200 | Não confere status `recebida`, período nem valor |

## Problemas encontrados

### 1. O teste quinzenal foi pulado

**Onde:** `suite-ia/tests/api.spec.ts`, linhas 36 a 47.

**Por que é um problema:** o comentário diz que o teste é instável porque o ERP às vezes ainda não tem o pedido. Na v2 o pedido quinzenal é recusado com `periodo inválido: QUINZENA`. Pular o teste esconde o bug 002 e o bug 001. O envio da v2 é em segundo plano, então a consulta imediata pode mesmo chegar cedo; a correção é esperar a caixa do ERP, não desligar o caso.

**Como corrigir:** reativar o teste, esperar a pré-locação do `id` criado e exigir `periodo === "QUINZENAL"` e `status === "recebida"`.

### 2. A integração só confere se o ERP responde

**Onde:** `suite-ia/tests/api.spec.ts`, linhas 49 a 54.

**Por que é um problema:** `status 200` na caixa de entrada não diz se a pré-locação foi aceita. Um pedido `rejeitada` também deixa a rota em 200. É falso verde no risco mais grave: cliente achando que a loja recebeu.

**Como corrigir:** depois do `POST /api/pedidos`, ler a caixa e o pedido no site. Se o ERP recusou, o site precisa estar `falha_integracao`.

### 3. O valor "correto" é o que a própria v2 calculou

**Onde:** `suite-ia/tests/api.spec.ts`, linhas 15 a 28.

**Por que é um problema:** o esperado sai de `POST /api/checkout/resumo` da v2. O teste compara a v2 com ela mesma. Preço de outra loja ou proteção sobre o frete passam se os dois endpoints repetirem o mesmo erro. O status esperado é `enviado_loja`, que a v2 devolve mesmo quando o ERP recusa.

**Como corrigir:** fixar o total a partir do README ou da SPEC, por exemplo 359,60 no semanal da betoneira na L01 sem proteção, e conferir a caixa do ERP.

### 4. A confirmação da retirada não é verificada

**Onde:** `suite-ia/tests/checkout-retirada.spec.ts`, linhas 31 e 32.

**Por que é um problema:** `expect(page.locator('#confirmacao')).toBeTruthy()` não espera o elemento e não lê o texto. O locator existe como objeto mesmo antes da confirmação. O teste pode passar sem o pedido ter sido confirmado.

**Como corrigir:** `await expect(page.locator('#confirmacao')).toContainText('enviado para a loja')` e, no mesmo teste, conferir a caixa do ERP.

### 5. A entrega aceita seguir sem frete e comemora o "enviado"

**Onde:** `suite-ia/tests/checkout-entrega.spec.ts`, linhas 25 a 36.

**Por que é um problema:** o comentário diz que, depois de salvar o endereço, o fluxo avança para o resumo com o frete calculado. A SPEC exige escolher o frete antes do resumo. O teste trata esse avanço como sucesso e ainda espera "enviado para a loja", sem valor e sem ERP. Não escolhe "Entrega normal" e não confere R$ 35,00 nem o total R$ 394,60 do critério de aceite 2.

**Como corrigir:** depois de salvar, exigir as opções de frete, escolher a normal, e só então conferir frete, total e a pré-locação.

### 6. O catálogo não confere preço por loja

**Onde:** `suite-ia/tests/catalogo.spec.ts`, linhas 4 a 19.

**Por que é um problema:** "preços corretos por loja" vira "algum card contém R$". O indisponível é o 8º card, não o código do equipamento. Se a ordem mudar, o teste quebra ou passa no card errado. Não troca para a L01 nem compara valor nenhum, então o cache que mistura lojas passa.

**Como corrigir:** abrir a loja, localizar o card pelo `data-codigo` e comparar o preço com o valor daquela loja.

### 7. Esperas fixas, data fixa no meio do teste e URL padrão falsa

**Onde:** `suite-ia/playwright.config.ts`, linha 9; `waitForTimeout` nos três arquivos de tela; `checkout-retirada.spec.ts`, linha 22.

**Por que é um problema:** sem `BASE_URL`, a suíte aponta para `https://loja.andaimeazul.example`, que não é o ambiente local. `waitForTimeout` deixa o teste lento e ainda assim instável. A data `2026-11-19` só existe se o servidor estiver com a data certa; a suíte não fixa `HOJE`. `retries: 2` pode pintar de verde uma falha intermitente.

**Como corrigir:** `baseURL` local obrigatório, `HOJE=2026-11-18`, esperar o elemento em vez do relógio, e retry só com causa conhecida.

### 8. Os testes de API dependem da ordem

**Onde:** `suite-ia/tests/api.spec.ts`, linhas 13 e 31.

**Por que é um problema:** `pedidoId` é preenchido pelo primeiro teste e lido pelo segundo. Rodar o segundo sozinho falha. A suíte não reseta os dados entre os casos.

**Como corrigir:** cada teste cria o próprio pedido e chama `POST /_reset` no início.

## O que dá para aproveitar

A ideia de cobrir catálogo, retirada, entrega e API está certa. Os dados fictícios e a chave local do ERP também. Não reaproveitei os asserts. Na suíte de `regressao/` mantive o Playwright e o fluxo de checkout, com valor esperado fixo, reset, espera pela caixa do ERP e falha explícita na v2 quando o bug aparece.

## Como você revisaria a próxima suíte gerada por IA

1. O esperado veio do README ou da SPEC, ou foi copiado da resposta da própria v2?
2. O teste falha se o ERP recusar o pedido?
3. Algum caso relevante está `skip` ou `fixme`?
4. Preço, loja e equipamento são conferidos por código, não por "aparece R$"?
5. A suíte roda sozinha, com data fixa, sem depender da ordem dos testes?
6. Um teste verde continuaria verde se o total estivesse errado?
