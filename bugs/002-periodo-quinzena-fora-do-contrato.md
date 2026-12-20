# [002] v2 envia o período quinzenal ao ERP como "QUINZENA" e a loja recusa

**Severidade:** Alta
**Versão afetada:** v2
**Camada:** Integração com ERP
**Ambiente:** `HOJE=2026-11-18`, v2 (site :3002, ERP :4002), loja L01, EQ-1001, retirada, dados fictícios ("Teste QA", CPF 12345678901)

## Passos para reproduzir

1. Subir a v2: `$env:HOJE="2026-11-18"; node server.js v2`
2. Zerar os dados: `Invoke-RestMethod -Method Post http://localhost:3002/_reset`
3. Criar um pedido quinzenal:
   ```powershell
   $body = @{ loja="L01"; codigo="EQ-1001"; quantidade=1; periodo="quinzenal"; locacaoProtegida=$false; modalidade="RETIRADA"; cliente=@{nome="Teste QA"; documento="12345678901"; email="qa@exemplo.com"}; dataProgramada="2026-11-19"; aceiteTermos=$true } | ConvertTo-Json -Depth 5
   Invoke-RestMethod -Method Post -Uri http://localhost:3002/api/pedidos -ContentType "application/json" -Body $body | Out-Null
   ```
4. Ler o que o ERP recebeu:
   ```powershell
   (Invoke-RestMethod -Headers @{"x-api-key"="chave-local-desafio"} http://localhost:4002/v1/pre-locacoes).itens | Select-Object status, motivo, @{n="periodoEnviado";e={$_.payload.periodo}}
   ```

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, "Contrato de integração com o ERP": o campo `periodo` da pré-locação aceita `DIARIO`, `SEMANAL`, `QUINZENAL` ou `MENSAL`. A SPEC diz que "o restante do contrato não muda" (seção 2.6), e o changelog lista o contrato das rotas como sem alterações, só com campos de entrega acrescentados. Esperado: período `QUINZENAL`, pré-locação `recebida`.

## Resultado obtido

O site envia `periodo: "QUINZENA"`. O ERP responde `rejeitada`, com o motivo `periodo inválido: QUINZENA`. Os períodos `DIARIO`, `SEMANAL` e `MENSAL`, com o preço correto da loja, foram `recebida` (ver Evidência).

## Causa provável

Hipótese, sem ter lido o código: o changelog traz o item "Padronização dos períodos enviados ao ERP", sem detalhar o que mudou. É provável que o mapeamento de nomes tenha trocado `QUINZENAL` por `QUINZENA`.

## Impacto

Todo pedido quinzenal testado é recusado pelo ERP. O caso reproduzido foi só L01, EQ-1001 e retirada. A extensão às outras lojas e equipamentos é provável, mas não foi testada pedido a pedido.

Na v1, o quinzenal existe em 7 equipamentos na L01, 8 na L02 e 6 na L03: **21 combinações** loja × equipamento. Comando usado na porta 3001:

```powershell
foreach ($l in "L01","L02","L03") { $n = ((Invoke-RestMethod "http://localhost:3001/api/catalogo?loja=$l").itens | Where-Object { $_.periodosDisponiveis -contains "quinzenal" }).Count; "$l : $n equipamentos com quinzenal" }
```

Saída: `L01 : 7`, `L02 : 8`, `L03 : 6`.

Como o site confirma o pedido mesmo assim (bug 001), o cliente acredita que o pedido foi enviado e a loja não recebe nada.

## Evidência

- Caixa do ERP depois do pedido quinzenal: `rejeitada`, `periodo inválido: QUINZENA`.
- Teste de isolamento, com o cache da própria L01: `DIARIO`, `SEMANAL` e `MENSAL` ficaram `recebida`, e só `QUINZENA` ficou `rejeitada`.

## Coberto pela suíte de regressão?

Ainda não. Previsto: teste de API que cria um pedido quinzenal e confere, na caixa do ERP, `periodo === "QUINZENAL"` e `status === "recebida"`. Deve passar na v1 e ficar vermelho na v2.
