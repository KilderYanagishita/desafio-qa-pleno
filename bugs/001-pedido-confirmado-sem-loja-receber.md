# [001] Site confirma ao cliente um pedido que o ERP recusou

**Severidade:** Crítica
**Versão afetada:** v2 (a v1 não foi testada com recusa do ERP)
**Camada:** Integração com ERP
**Ambiente:** `HOJE=2026-11-18`, v2 (site :3002, ERP :4002), loja L01, EQ-1001, retirada, dados fictícios ("Teste QA", CPF 12345678901)

## Passos para reproduzir

1. Subir a v2: `$env:HOJE="2026-11-18"; node server.js v2`
2. Zerar os dados: `Invoke-RestMethod -Method Post http://localhost:3002/_reset`
3. Criar um pedido quinzenal (o ERP o recusa, ver bug 002):
   ```powershell
   $body = @{ loja="L01"; codigo="EQ-1001"; quantidade=1; periodo="quinzenal"; locacaoProtegida=$false; modalidade="RETIRADA"; cliente=@{nome="Teste QA"; documento="12345678901"; email="qa@exemplo.com"}; dataProgramada="2026-11-19"; aceiteTermos=$true } | ConvertTo-Json -Depth 5
   (Invoke-RestMethod -Method Post -Uri http://localhost:3002/api/pedidos -ContentType "application/json" -Body $body) | Select-Object id, status, integracao | ConvertTo-Json
   ```
4. Consultar a caixa de entrada do ERP:
   ```powershell
   (Invoke-RestMethod -Headers @{"x-api-key"="chave-local-desafio"} http://localhost:4002/v1/pre-locacoes).itens | Select-Object status, motivo
   ```

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, seção "Envio para a loja": se o ERP recusa ou não responde, o pedido fica `falha_integracao`, com o motivo em `integracao.erro`, e a tela avisa que o pedido **não** chegou à loja. "Nunca confirmamos ao cliente um pedido que a loja não recebeu."

## Resultado obtido

O site devolve `status: enviado_loja`, com `idPreLocacao: null` e `erro: null`. A tela mostra "Pedido #N enviado para a loja". Na caixa do ERP, o mesmo pedido aparece como `rejeitada` (`periodo inválido: QUINZENA`). O cliente é informado de um envio que a loja nunca recebeu.

## Causa provável

Hipótese, sem ter lido o código: o changelog descreve "Confirmação mais rápida", com o envio ao ERP em segundo plano. O status `enviado_loja` provavelmente é gravado antes da resposta do ERP, e a recusa depois não volta para o pedido.

## Impacto

Qualquer pedido que o ERP recuse aparece como enviado ao cliente. Nos testes, todas as recusas (nome de período inválido e `valorUnitario` divergente) tiveram `enviado_loja` no site, e nenhuma virou `falha_integracao`. Hoje há duas fontes de recusa já confirmadas: todo pedido quinzenal (bug 002) e pedidos com preço vindo de outra loja (bug 003). O cliente espera o equipamento na obra, a loja não sabe do pedido e ninguém é avisado.

## Evidência

- Resposta do POST: `status: enviado_loja`, `idPreLocacao: null`.
- Caixa do ERP: `rejeitada`, motivo `periodo inválido: QUINZENA`.
- Tela: "Pedido #N enviado para a loja".

## Coberto pela suíte de regressão?

Sim. Em `regressao/tests/api.spec.js`, o teste `[bug-001] se o ERP recusa, o site não marca o pedido como enviado`, e em `regressao/tests/ui.spec.js`, `[bug-001] a tela não diz que enviou um pedido quinzenal que o ERP recusou`. Passam na v1. Na v2 a falha é esperada.