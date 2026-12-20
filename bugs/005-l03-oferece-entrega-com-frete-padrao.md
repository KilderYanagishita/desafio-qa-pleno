# [005] L03 oferece entrega com frete que a loja não cadastrou

**Severidade:** Alta
**Versão afetada:** v2
**Camada:** API do site
**Ambiente:** `HOJE=2026-11-18`, v2 (site :3002), loja L03

## Passos para reproduzir

1. Subir a v2: `$env:HOJE="2026-11-18"; node server.js v2`
2. Ver se cada loja oferece entrega:
   ```powershell
   (Invoke-RestMethod http://localhost:3002/api/lojas).itens | ForEach-Object { "$($_.codLoja) entrega=$($_.entrega)" }
   ```
3. Ver as opções de frete da L03:
   ```powershell
   (Invoke-RestMethod "http://localhost:3002/api/checkout/frete?loja=L03").opcoes | ForEach-Object { "$($_.id) $($_.valor)" }
   ```
4. Na tela, escolher a L03, um equipamento e, em "Como receber", marcar "Receber no endereço".

## Resultado esperado (e a fonte: README, SPEC ou changelog)

SPEC, seção 2.3: lojas sem tabela de frete cadastrada continuam oferecendo apenas retirada. Hoje só L01 e L02 têm tabela. L01: normal R$ 35,00 e rápida R$ 60,00. L02: normal R$ 45,00 e rápida R$ 80,00.

SPEC, critério de aceite 4: na L03, a opção "Receber no endereço" não é oferecida.

O changelog diz que a v2 aplica frete padrão (R$ 20,00 normal / R$ 40,00 rápida) em loja sem tabela. Isso contradiz a SPEC aprovada. O esperado é a SPEC.

## Resultado obtido

`GET /api/lojas` na v2 devolve `entrega=True` para L01, L02 e L03. Na v1 as três estão `False`, porque a v1 não tem entrega.

Frete da v2:
- L01: normal 35, rápida 60 (bate com a SPEC)
- L02: normal 45, rápida 80 (bate com a SPEC)
- L03: normal **20**, rápida **40** (frete que a loja não cadastrou)

Na tela da L03 a opção "Receber no endereço" aparece, com Entrega normal R$ 20,00 e Entrega rápida R$ 40,00. Um pedido de entrega na L03 chegou a ser montado e enviado ao ERP com `modalidade: ENTREGA` e `taxaEntrega: 20`.

## Causa provável

Em `src/frete/v2.js`, `opcoes` devolve a tabela da loja ou, se a loja não tem tabela, a constante `PADRAO` (20 e 40). `lojaFazEntrega` fica verdadeiro para qualquer loja, porque o padrão tem opções. Por isso a L03 entra como loja com entrega.

## Impacto

A única loja que a SPEC manda manter só com retirada passa a aceitar entrega, com um valor que a franquia não definiu. O critério de aceite 4 falha. L01 e L02, neste ponto, cobram o frete da SPEC.

O pedido de entrega na L03 ainda pode ser recusado por outro bug (preço de outra loja, bug 003). O defeito deste arquivo é anterior a isso: a entrega não deveria ser oferecida.

## Evidência

- v2 `GET /api/lojas`: L01, L02 e L03 com `entrega=True`.
- v2 `GET /api/checkout/frete?loja=L03`: normal 20, rápida 40.
- Tela da L03: "Receber no endereço", Entrega normal R$ 20,00 e Entrega rápida R$ 40,00.

## Coberto pela suíte de regressão?

Sim. Em `regressao/tests/entrega.spec.js`, `[bug-005] L03 não oferece entrega`, e em `regressao/tests/ui.spec.js`, `[bug-005] na L03 a tela não oferece receber no endereço`. Na v2 a falha é esperada.
