# Matriz de cobertura

## Como ler esta matriz

- **Manual:** explorado na tela ou por comando, com evidência no arquivo do bug.
- **Automatizado:** coberto em `regressao/`. Na v2, falha esperada significa que o teste encontrou o bug.
- **Parcial:** a regra foi vista em um caso, não em todas as combinações.
- **Não coberto:** ficou de fora, com o motivo na estratégia.

## Risco × cobertura

| # | Risco | Área | Como foi coberto | Camada | Automatizado? | Resultado | Bug |
|---|---|---|---|---|---|---|---|
| 1 | Site confirma pedido que a loja não recebeu | Integração | Pedido quinzenal, status do site e caixa do ERP | API, UI e integração | Sim, falha esperada na v2 | v2 confirma envio com ERP `rejeitada` | 001 |
| 2 | Período fora do contrato | Integração | Pedido quinzenal e leitura de `payload.periodo` | integração | Sim, falha esperada na v2 | v2 envia `QUINZENA` | 002 |
| 3 | Preço de outra loja | Catálogo | Consulta L03 e depois L01; comparação com a v1 | API | Sim, falha esperada na v2 | v2 devolve 339,60 no lugar de 359,60 | 003 |
| 4 | Período sem preço oferecido | Catálogo | EQ-1003 e EQ-1007 na L01; medição manual nas 3 lojas | API | Sim, falha esperada na v2 | 7 combinações; 4 saem a R$ 0,00 | 004 |
| 5 | L03 oferece entrega | Entrega | `GET /api/lojas` e tela da L03 | API e UI | Sim, falha esperada na v2 | Entrega normal R$ 20 e rápida R$ 40 | 005 |
| 6 | Proteção calculada sobre o frete | Valores | Resumo L01, semanal, proteção e entrega normal | API | Sim, falha esperada na v2 | LP R$ 39,46 em vez de R$ 35,96 | 006 |
| 7 | Feriado oferecido como dia útil | Datas | `GET /api/checkout/datas` com `HOJE=2026-11-18` | API | Sim, falha esperada na v2 | v2 inclui 20/11 e omite 25/11 | 007 |
| 8 | Entrega na loja com tabela | Entrega | Pedido L01, frete normal, total 394,60 e caixa do ERP | API, UI e integração | Sim | Passa na v2, com o atalho do botão de endereço na tela | — |
| 9 | Estoque da loja | Catálogo | Catálogo das três lojas, v1 × v2; lavadora L02 com estoque 0 | API | Sim | Igual nas duas versões | — |

## Cobertura por regra de negócio

| Regra | Fonte | Cenários testados | Situação |
|---|---|---|---|
| Preço por período da tabela da loja | README | Exemplo 692,23; semanal 359,60; cache entre lojas | Automatizado. Falha na v2 quando o cache mistura lojas |
| Período sem preço não é oferecido | README | EQ-1003 e EQ-1007 na L01; 7 combinações medidas à mão | Automatizado na L01. Falha esperada na v2 |
| Catálogo/preço sempre da loja escolhida | README | L01 depois de L03; estoque da L02 | Automatizado. Preço falha na v2; estoque passa |
| Locação Protegida | README / SPEC | Retirada 692,23; entrega com proteção | Automatizado. Retirada passa. Entrega falha na v2. Pergunta ao PO sobre a base |
| Estoque por loja | README | Três lojas, v1 × v2; lavadora indisponível na L02 | Automatizado. Passa |
| Janela de 4 dias úteis e feriados | README | `HOJE=2026-11-18` | Automatizado para essa data. Demais feriados não varridos |
| Entrega: endereço completo e frete obrigatório | SPEC | Pedido com endereço e frete normal; total 394,60 | Automatizado na API. Na tela, o teste de sucesso evita o envio acidental do botão Salvar |
| Lojas sem tabela de frete: só retirada | SPEC | L03 na API e na tela | Automatizado. Falha esperada na v2 |
| Envio da pré-locação e tratamento de recusa | README | Pedido aceito e pedido quinzenal recusado | Automatizado. Recusa falha na v2 |
| Contrato da pré-locação com o ERP | README | `SEMANAL`, `QUINZENAL`, taxa e endereço na entrega aceita | Automatizado. Quinzenal falha na v2 |
| Contrato das rotas da API do site | README | versão, catálogo, datas, resumo, pedidos, lojas | Parcial. As rotas usadas nos cenários acima foram exercitadas; não há um teste por campo de cada rota |

## Lacunas conhecidas

- Feriados além de 20/11/2026 e a tabela de 2027.
- Pedido com os períodos que a v2 inventou, para ver se o ERP aceita ou recusa.
- Frete obrigatório na tela, com o clique real em "Salvar endereço".
- Recusa do ERP provocada na v1 por um motivo que não seja o quinzenal. O teste do bug 001 na v1 passa porque o quinzenal é aceito; a recusa em si foi observada na v2.
- Validação de CPF, termos e quantidade acima do estoque: regras da v1 não reexecutadas nesta rodada.
