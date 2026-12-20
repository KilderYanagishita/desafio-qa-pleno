# Estratégia de teste

## Contexto e objetivo da validação

A v2 vai para produção na sexta e traz a entrega no endereço. Cada pedido do site vira uma pré-locação no ERP da loja: se o cliente acha que pediu e a loja não recebeu, o equipamento não chega na obra. Se o valor sai errado, a cobrança sai errada.

A pergunta desta validação é se a v2 pode substituir a v1. A feature nova precisa cumprir a SPEC, e o que já funcionava na v1 precisa continuar igual.

## Análise de risco

| Área | O que pode dar errado | Impacto se acontecer | Probabilidade | Prioridade |
|---|---|---|---|---|
| Integração com o ERP | O site confirma um pedido que a loja recusou ou não recebeu | Cliente espera o equipamento e a loja não sabe do pedido | Alta: o changelog muda o envio para segundo plano | 1 |
| Contrato da pré-locação | Período, valor ou modalidade fora do que o ERP aceita | Pedido recusado; a loja não separa o equipamento | Alta: o changelog fala em padronizar os períodos | 2 |
| Preço por loja | Catálogo mostra a tabela de outra franquia | Valor errado na tela e recusa no ERP | Alta: o changelog introduz cache de 10 minutos | 3 |
| Período e preço | Período sem cadastro aparece, inclusive a R$ 0,00 | Cliente escolhe uma opção que a loja não vende | Alta: o changelog muda essa regra | 4 |
| Entrega | Loja sem tabela de frete passa a entregar, ou o frete não entra no total | Taxa inventada, ou pedido de entrega sem o valor combinado | Média: a SPEC e o changelog discordam na L03 | 5 |
| Locação Protegida | Percentual calculado sobre uma base diferente | Cobrança a mais em todo pedido de entrega com proteção | Média: README e SPEC usam frases diferentes | 6 |
| Datas | Feriado oferecido como dia útil | Agendamento em dia que a operação não considera útil | Média: a lista manual virou cálculo | 7 |
| Estoque, cliente e termos | Quantidade acima do estoque, CPF inválido ou termos sem aceite | Pedido inválido segue adiante | Baixa: o changelog diz que estoque não muda | 8 |

## Fontes de verdade usadas

O esperado veio do README (regras da v1 e contratos) e da SPEC aprovada. O changelog serviu para saber o que o time diz ter mudado, não para definir o correto. Quando o changelog contradiz o README ou a SPEC, vale o documento de produto, e a divergência vai para `PERGUNTAS_AO_PO.md` se ainda houver leitura possível dos dois lados.

Divergências tratadas assim:

- Frete padrão na L03: o changelog cria R$ 20,00 e R$ 40,00. A SPEC, seção 2.3 e o critério de aceite 4, diz que loja sem tabela só oferece retirada. Adotei a SPEC. Não é dúvida: o aceite é explícito.
- Período sem preço: o changelog manda usar a diária. O README manda não oferecer o período. Adotei o README. A retirada precisa continuar como na v1 (critério de aceite 6).
- Locação Protegida: o README diz percentual sobre o subtotal dos equipamentos. A SPEC diz "sobre o valor da locação, como hoje". "Como hoje" aponta para o README, então o bug 006 usa essa leitura. A frase da SPEC ainda é ambígua o bastante para perguntar ao PO.
- Confirmação do pedido: o README é claro. Nunca confirmar ao cliente um pedido que a loja não recebeu.

A comparação v1 × v2 mostrou o que mudou. A caixa `GET /v1/pre-locacoes` mostrou o que a loja de fato recebeu. O código foi lido só para apontar a causa provável, depois do comportamento observado.

## Abordagem por área

| Área | Como testei | Camada | Por quê |
|---|---|---|---|
| Integração | Pedido recusado pelo ERP e leitura da caixa de pré-locações, junto com o status devolvido pelo site | API e integração | A tela pode dizer "enviado" e a loja ter recusado. O prejuízo está no que o ERP recebeu |
| Contrato do ERP | Pedidos nos quatro períodos, com o nome enviado em `payload.periodo` | Integração | O nome `QUINZENA` só aparece na caixa do ERP |
| Preço por loja | Catálogo das três lojas na v1 e na v2, reiniciando a v2 e mudando a primeira loja consultada | API, e a tela para ver o valor no card | O cache depende da ordem das consultas. A API mede as 85 combinações de preço |
| Período sem preço | Os 7 períodos que a v1 devolve como `null`, medidos com a própria loja no cache | API | Separar este bug do cache exige reiniciar a v2 |
| Entrega | `GET /api/lojas`, `GET /api/checkout/frete` e o fluxo na tela da L01 e da L03 | API e tela | O critério de aceite 4 é sobre a L03 não oferecer entrega |
| Locação Protegida | Resumo com entrega e proteção na L01, com o preço da própria loja | API | O valor em reais sai direto do resumo |
| Datas | `GET /api/checkout/datas` nas duas versões, com `HOJE=2026-11-18` | API | A janela de 4 dias úteis é determinística com a data fixa |
| Estoque | Catálogo das três lojas, v1 × v2 | API | O changelog diz que o estoque continua vindo do ERP. A comparação confirmou |

A exploração na tela veio antes: troca de loja, checkout de retirada e o exemplo do README (L01, Betoneira, quinzenal, quantidade 1, com Locação Protegida, total R$ 692,23 nas duas versões). Esse caso passou e não bastou. Os problemas apareceram em outra loja, em outro período e na caixa do ERP.

## O que decidi NÃO testar

| Ficou de fora | Por quê | Risco que estou aceitando |
|---|---|---|
| Os outros 12 feriados de 2026 e a tabela de 2027 | Cada data de referência exige reiniciar o servidor. Com `HOJE=2026-11-18` já ficou provado que a v2 oferece 20/11, feriado da tabela | Outro feriado da lista da operação pode estar ausente no cálculo automático. A causa provável (lista fixa incompleta) torna isso plausível, mas não medi |
| Pedido de cada uma das 7 combinações de período sem preço | O catálogo já prova que a v2 oferece o que a loja não cadastrou. O tempo foi para os bugs que impedem o pedido de chegar à loja | Não sei, caso a caso, se o ERP aceita o valor inventado ou recusa |
| Carga, desempenho e o cache depois de 10 minutos | O desafio é de regra de negócio e integração, em cerca de 4 horas | Não medi se o preço velho permanece depois que o ERP muda a tabela |
| Vários equipamentos no mesmo pedido, cupom, login e pagamento | Não existem neste site | Nenhum, dentro do escopo do desafio |
| Compatibilidade de navegador e layout em celular | O risco desta release é valor e pedido perdido, não apresentação | Um defeito visual pode passar. Não muda a decisão de release |
| Recusa forçada na v1 | O bug 001 está descrito como v2. A v1 não foi submetida ao mesmo pedido recusado | Não provei, neste relatório, que a v1 devolve `falha_integracao` nesse mesmo cenário |

## Ambiente e dados

As duas versões subiram lado a lado, com a data fixa:

```powershell
$env:HOJE="2026-11-18"; node server.js v1
$env:HOJE="2026-11-18"; node server.js v2
```

v1: site `http://localhost:3001`, ERP `http://localhost:4001`. v2: site `http://localhost:3002`, ERP `http://localhost:4002`. A data 18/11/2026 foi escolhida porque o dia seguinte útil esbarra no feriado de 20/11, e porque o README usa essa data no exemplo de `GET /api/checkout/datas`.

Os pedidos usaram dados fictícios: nome "Teste QA", CPF `12345678901`, e-mail `qa@exemplo.com`. Entre um cenário e outro, o estado voltou com `POST /_reset` ou reiniciando o processo da v2. O reinício também zera o cache de preço, que dura 10 minutos e não separa a loja.

A chave do ERP usada nas consultas foi a do README, `chave-local-desafio`.

## Limitações da minha análise

- Não varri a tabela inteira de feriados.
- Não fechei pedido com os 7 períodos que a v2 inventou.
- O bug 006 depende de uma leitura da SPEC. Se o PO disser que o frete entra na base da Locação Protegida, esse item deixa de ser bug e vira comportamento aceito. Os outros seis bugs não dependem dessa resposta.
- A suíte em `regressao/` cobre os sete bugs. Na v2, esses testes falham de propósito. O clique real em "Salvar endereço" não está coberto: o teste de sucesso da entrega impede o botão de enviar o formulário, para conseguir escolher o frete.
