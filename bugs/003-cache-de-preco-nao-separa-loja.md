# [003] Cache de preços da v2 usa a tabela de uma loja nas outras

**Severidade:** Alta
**Versão afetada:** v2
**Camada:** API do site
**Ambiente:** `HOJE=2026-11-18`, v2 recém-iniciada (site :3002). A v1 (:3001) é a referência de preço.

## Passos para reproduzir

1. Subir a v2 do zero, para o cache começar vazio: `$env:HOJE="2026-11-18"; node server.js v2`
2. Consultar a L03 primeiro. Isso grava a tabela dela no cache:
   ```powershell
   Invoke-RestMethod "http://localhost:3002/api/catalogo?loja=L03" | Out-Null
   ```
3. Pedir o mesmo equipamento na L01 e comparar com a v1:
   ```powershell
   foreach ($v in @(3001,3002)) {
     $p = ((Invoke-RestMethod "http://localhost:$v/api/catalogo?loja=L01").itens | Where-Object codigo -eq "EQ-1005").precos
     "$v d=$($p.diario) s=$($p.semanal) q=$($p.quinzenal) m=$($p.mensal)"
   }
   ```

A ordem importa. Quem for consultado primeiro define o preço das outras lojas pelos 10 minutos seguintes. Reinicie a v2 antes de repetir.

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, seção "Loja": catálogo, preço e estoque são sempre da loja escolhida. Cada franquia tem a própria tabela. O changelog diz que a carga de dados do ERP não muda nesta versão. O cache de 10 minutos é uma melhoria anunciada, mas não autoriza mostrar o preço de outra loja.

Para o EQ-1005 na L01, a v1 (e a tabela real) é diário 159,90, semanal 639,60, quinzenal 1.119,30 e mensal 1.918,80.

## Resultado obtido

Depois de consultar a L03, a v2 devolve na L01 os preços da L03: diário 149,90, semanal 599,60, quinzenal 1.049,30 e mensal 1.798,80.

Com a L03 como primeira loja consultada, 55 dos 85 preços que existem na v1 ficaram diferentes na v2, todos na L01 e na L02. A L03, dona do cache, não divergiu. A maior diferença nesse estado foi a do EQ-1004 mensal na L02: R$ 1.620,00 na v1 e R$ 1.428,00 na v2 (R$ 192,00 a menos).

O estoque não entra nesse problema: nas três lojas, a quantidade da v2 bate com a da v1.

## Causa provável

Em `src/catalogo/v2.js`, a função `tabelaDePreco` guarda o preço numa `Map` cuja chave é só `item.codigoEquipamento`. Não entra o código da loja. A entrada vale `VALIDADE_MS` (10 minutos). A primeira loja que carregar o equipamento responde por ele em todas as lojas até o prazo acabar. O estoque continua sendo lido do ERP a cada consulta, por isso não é afetado.

## Impacto

O cliente vê e o pedido sai com o preço de outra franquia. O ERP compara `valorUnitario` com a tabela da loja do pedido e recusa. Exemplo já medido, com o cache da L03 e a Betoneira (EQ-1001) diária na L01: o site enviou 84,90 e a tabela da L01 é 89,90 (`valorUnitario divergente`). Como o site mesmo assim responde `enviado_loja` (bug 001), o cliente acha que a loja recebeu o pedido.

O número 55 de 85 vale só para este estado do cache (L03 primeiro). Se a L01 for a primeira, quem fica com o preço errado são a L02 e a L03. O bug não é um preço fixo: é a loja errada, por até 10 minutos.

Comando da contagem, com a L03 consultada antes:

```powershell
Invoke-RestMethod "http://localhost:3002/api/catalogo?loja=L03" | Out-Null
$n=0; $t=0
foreach ($l in "L01","L02","L03") {
  $v1=(Invoke-RestMethod "http://localhost:3001/api/catalogo?loja=$l").itens
  $v2=(Invoke-RestMethod "http://localhost:3002/api/catalogo?loja=$l").itens
  foreach ($i in $v1) {
    $j=$v2 | Where-Object codigo -eq $i.codigo
    foreach ($p in "diario","semanal","quinzenal","mensal") {
      if ($null -ne $i.precos.$p) {
        $t++
        if ($i.precos.$p -ne $j.precos.$p) { $n++; "$l $($i.codigo) $p v1=$($i.precos.$p) v2=$($j.precos.$p)" }
      }
    }
  }
}
"Divergentes: $n de $t precos existentes"
```

Saída final obtida: `Divergentes: 55 de 85 precos existentes`.

## Evidência

- EQ-1005 na L01, v2 depois da L03: 149,9 / 599,6 / 1049,3 / 1798,8. Na v1: 159,9 / 639,6 / 1119,3 / 1918,8.
- Contagem: 55 de 85 preços existentes divergentes.
- Pedido com cache da L03: ERP `rejeitada`, motivo `valorUnitario divergente para EQ-1001: enviado 84.9, tabela 89.9`.

## Coberto pela suíte de regressão?

Sim. Em `regressao/tests/api.spec.js`, o teste `[bug-003] preço da L01 continua o da L01 depois de consultar a L03`. Passa na v1. Na v2 a falha é esperada.
