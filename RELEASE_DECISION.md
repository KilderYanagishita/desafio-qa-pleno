# Decisão de release — v2

## Decisão: GO / NO-GO

**Decisão:** NO-GO

**Data da análise:** 20/12/2026

**Versões comparadas:** v1 (produção) × v2 (release candidate)

## Justificativa

A v2 não pode subir. O problema que sozinho derruba o release é o bug 001: o site confirma ao cliente um pedido que o ERP recusou. O README diz que nunca confirmamos um pedido que a loja não recebeu. Na v2, o pedido quinzenal da L01 volta `enviado_loja`, a tela diz "enviado para a loja", e a caixa do ERP registra `rejeitada` com `periodo inválido: QUINZENA`. O cliente espera o equipamento na obra e a loja não tem o pedido.

Há outros bloqueios no mesmo release. Todo pedido quinzenal testado foi recusado pelo nome do período. O cache de preço faz uma loja mostrar a tabela de outra, e o ERP recusa o valor. A L03 oferece entrega com frete que a SPEC não autoriza. A Locação Protegida na entrega cobra a mais. O feriado de 20/11/2026 entra como dia útil.

O caminho feliz da entrega na L01, sem proteção, com frete normal, chegou ao ERP com taxa 35 e total 394,60. Isso não compensa os pedidos que a loja não recebe.

## Resumo dos problemas encontrados

| # | Problema | Severidade | Impacto medido | Bloqueia? |
|---|---|---|---|---|
| 001 | Site confirma pedido recusado pelo ERP | Crítica | Pedido quinzenal da L01: site `enviado_loja`, ERP `rejeitada` | Sim |
| 002 | v2 envia `QUINZENA` em vez de `QUINZENAL` | Alta | 21 combinações com quinzenal na v1: 7 na L01, 8 na L02, 6 na L03. O pedido foi reproduzido na L01 | Sim |
| 003 | Cache de preço não separa a loja | Alta | Com a L03 consultada primeiro, 55 de 85 preços existentes divergiram. Maior diferença vista: R$ 192,00 | Sim |
| 004 | Período sem preço vira valor | Alta | 7 combinações; 4 saem a R$ 0,00 | Sim |
| 005 | L03 oferece entrega com frete padrão | Alta | Frete R$ 20,00 e R$ 40,00, contra o critério de aceite 4 | Sim |
| 006 | Locação Protegida inclui o frete | Média | No caso medido, R$ 3,50 a mais. O ERP aceitou o pedido | Sim, até o PO responder; a leitura adotada é a do README |
| 007 | 20/11/2026 oferecido como dia útil | Média | Com `HOJE=2026-11-18`, a v2 oferece 20/11 e deixa de oferecer 25/11 | Sim |

## Condições para liberar

1. Corrigir o envio ao ERP para só marcar `enviado_loja` depois da resposta `recebida`. Comprovar com os testes `[bug-001]` de API e de tela, que precisam passar na v2 sem falha esperada.
2. Enviar o período quinzenal como `QUINZENAL` e comprovar com o teste `[bug-002]`.
3. Incluir a loja na chave do cache de preço e comprovar com o teste `[bug-003]`.
4. Deixar de oferecer período sem preço e comprovar com o teste `[bug-004]`.
5. Tirar a entrega da L03 e comprovar com os testes `[bug-005]` de API e de tela.
6. Calcular a Locação Protegida só sobre o equipamento, ou obter do PO a decisão contrária por escrito. Comprovar com o teste `[bug-006]`.
7. Tratar 20/11 como feriado e comprovar com o teste `[bug-007]`.
8. Rodar `npm test` em `regressao/` e ver os testes `[bug-00N]` passando na v2, não como falha esperada.

## Riscos aceitos

Nenhum risco dos bugs acima é aceitável para sexta. Os riscos abaixo são do que não foi testado, e só entram na conversa depois das correções.

| Risco | Por que é aceitável | Como detectaríamos em produção |
|---|---|---|
| Outro feriado da tabela ausente no cálculo automático | Não é aceitável para o GO. Fica registrado porque a varredura não foi feita | Comparar `GET /api/checkout/datas` com a tabela do README em cada véspera de feriado |
| ERP aceitar o preço inventado de um período sem cadastro | Não medido. O catálogo já impede o GO | Acompanhar pré-locações `rejeitada` e pedidos com valor unitário fora da tabela |

## Recomendação de acompanhamento

Não subir a v2. Manter a v1.

Se mesmo assim a v2 for publicada, o gatilho de rollback é qualquer pré-locação `rejeitada` cujo pedido no site esteja `enviado_loja`, ou qualquer pedido quinzenal. Nos primeiros dias, olhar a caixa `GET /v1/pre-locacoes` de cada loja, os totais com Locação Protegida e entrega, e os agendamentos em 20/11/2026.
