# [007] v2 oferece 20/11/2026, feriado, como data de retirada ou entrega

**Severidade:** Média
**Versão afetada:** v2
**Camada:** API do site
**Ambiente:** `HOJE=2026-11-18`, v1 (:3001) e v2 (:3002)

## Passos para reproduzir

1. Subir as duas versões com a data fixa:
   ```powershell
   $env:HOJE="2026-11-18"; node server.js v1
   $env:HOJE="2026-11-18"; node server.js v2
   ```
2. Comparar as datas:
   ```powershell
   (Invoke-RestMethod http://localhost:3001/api/checkout/datas).datas -join ", "
   (Invoke-RestMethod http://localhost:3002/api/checkout/datas).datas -join ", "
   ```

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, seção "Data de retirada": o cliente escolhe uma data entre os próximos 4 dias úteis, a partir de amanhã. Dia útil é segunda a sexta, exceto feriados nacionais. A tabela da operação inclui **20/11/2026 (Consciência Negra)**.

Com hoje = 18/11/2026 (quarta), as datas esperadas são **19/11, 23/11, 24/11 e 25/11**. O 20/11 é feriado e o fim de semana 21 e 22 não entra.

SPEC, seção 2.4: a data de entrega segue a mesma regra da retirada.

O changelog diz que os feriados passaram a ser calculados automaticamente. Isso não autoriza tirar um feriado que a operação considera.

## Resultado obtido

- v1: `2026-11-19, 2026-11-23, 2026-11-24, 2026-11-25`
- v2: `2026-11-19, 2026-11-20, 2026-11-23, 2026-11-24`

A v2 oferece 20/11/2026 e, por isso, a janela termina em 24/11 em vez de 25/11.

## Causa provável

Em `src/calendario/v2.js`, a lista `FIXOS` tem `11-02` e `11-15`, e não tem `11-20`. A v1 guarda `2026-11-20` e `2027-11-20` na lista manual. O cálculo automático deixou a Consciência Negra de fora.

## Impacto

Com esta data de referência, o cliente pode marcar retirada ou entrega no feriado de 20/11, e deixa de ver o dia 25/11, que é útil. A loja pode receber um agendamento para um dia em que a operação não considera dia útil.

O que está provado é só esta data, com `HOJE=2026-11-18`. Os outros feriados da tabela, e o ano de 2027, não foram varridos: a data de referência só muda reiniciando o servidor.

## Evidência

Saída dos dois `GET /api/checkout/datas` acima, com `"hoje": "2026-11-18"`.

## Coberto pela suíte de regressão?

Ainda não. Previsto: teste de API que, com `HOJE=2026-11-18`, exige as quatro datas do README e a ausência de `2026-11-20`. Deve passar na v1 e ficar vermelho na v2.
