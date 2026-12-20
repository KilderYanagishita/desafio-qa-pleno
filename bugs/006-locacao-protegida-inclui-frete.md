# [006] Locação Protegida da v2 é calculada também sobre o frete

**Severidade:** Média
**Versão afetada:** v2
**Camada:** API do site
**Ambiente:** `HOJE=2026-11-18`, v2 recém-iniciada (site :3002), loja L01, EQ-1001, semanal, quantidade 1, Locação Protegida, entrega normal

## Passos para reproduzir

1. Subir a v2 do zero, para o preço ser o da L01: `$env:HOJE="2026-11-18"; node server.js v2`
2. Consultar a L01 e pedir o resumo:
   ```powershell
   Invoke-RestMethod "http://localhost:3002/api/catalogo?loja=L01" | Out-Null
   $body = @{ loja="L01"; codigo="EQ-1001"; quantidade=1; periodo="semanal"; locacaoProtegida=$true; modalidade="ENTREGA"; freteId="normal" } | ConvertTo-Json
   Invoke-RestMethod -Method Post -Uri http://localhost:3002/api/checkout/resumo -ContentType "application/json" -Body $body | Select-Object subtotalEquipamentos, valorLocacaoProtegida, taxaEntrega, total | ConvertTo-Json
   ```

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, seção "Locação Protegida": valor = percentual × subtotal dos equipamentos. O percentual da Betoneira na L01 é 10%.

Conta: 10% de R$ 359,60 = R$ 35,96. Total = 359,60 + 35,96 + 35,00 = **R$ 430,56**.

A SPEC, seção 2.5, diz que a Locação Protegida continua calculada sobre o valor da locação, "como hoje". "Como hoje" é a regra do README, sobre o equipamento. Se o PO entender que "valor da locação" inclui o frete, este item muda de bug para comportamento aceito. A pergunta fica em `PERGUNTAS_AO_PO.md`.

## Resultado obtido

O resumo da v2 devolveu:

- subtotal dos equipamentos: R$ 359,60
- Locação Protegida: **R$ 39,46**
- taxa de entrega: R$ 35,00
- total: **R$ 434,06**

R$ 39,46 é 10% de (359,60 + 35,00). O frete entrou na base. A diferença para o README é **R$ 3,50** neste pedido, igual a 10% do frete.

Numa medição anterior, com o cache ainda na L03, o subtotal veio R$ 339,60 e a LP veio R$ 37,46, que é 10% de (339,60 + 35,00). A mesma regra, com o preço errado do bug 003.

## Causa provável

Em `src/checkout/v2.js`, a função `resumo` calcula `aplicarPercentual(subtotal + taxa, item.lpPercentual)`. Na v1, `src/checkout/v1.js` usa só o `subtotal`.

## Impacto

Todo pedido de entrega com Locação Protegida cobra a mais o percentual da loja vezes o frete. Neste caso, R$ 3,50. Na L01, com LP de 10% e entrega rápida (R$ 60,00), a diferença seria R$ 6,00. O percentual muda por equipamento e loja, então o valor em reais muda com o pedido.

O ERP aceitou um pedido assim no teste anterior (Locação Protegida R$ 39,46 e total R$ 434,06, status `recebida`). Ele confere a soma do total, não a base da Locação Protegida. A cobrança a mais chega à loja.

## Evidência

```json
{
  "subtotalEquipamentos": 359.6,
  "valorLocacaoProtegida": 39.46,
  "taxaEntrega": 35,
  "total": 434.06
}
```

## Coberto pela suíte de regressão?

Ainda não. Previsto: teste de API do resumo com entrega e Locação Protegida, exigindo LP igual a percentual × subtotal dos equipamentos. Deve ficar vermelho na v2, salvo se o PO definir que o frete entra na base.
