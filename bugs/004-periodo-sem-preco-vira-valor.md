# [004] v2 oferece período sem preço, a R$ 0,00 ou pelo valor da diária

**Severidade:** Alta
**Versão afetada:** v2
**Camada:** API do site
**Ambiente:** `HOJE=2026-11-18`, v2 recém-iniciada (site :3002). A v1 (:3001) é a referência do que a loja cadastrou.

## Passos para reproduzir

O cache de preço (bug 003) mistura lojas. Para ver só este problema, reinicie a v2 e consulte **primeiro** a loja que vai medir.

1. Subir a v2 do zero: `$env:HOJE="2026-11-18"; node server.js v2`
2. Ler os períodos vazios na v1 e o que a v2 cobra, loja por loja. Reinicie a v2 antes de cada loja, e consulte essa loja primeiro:
   ```powershell
   (Invoke-RestMethod "http://localhost:3001/api/catalogo?loja=L02").itens | Where-Object { $_.codigo -in "EQ-1003","EQ-1005" } | ForEach-Object { "$($_.codigo) d=$($_.precos.diario) s=$($_.precos.semanal) q=$($_.precos.quinzenal) m=$($_.precos.mensal)" }
   (Invoke-RestMethod "http://localhost:3002/api/catalogo?loja=L02").itens | Where-Object { $_.codigo -in "EQ-1003","EQ-1005" } | ForEach-Object { "$($_.codigo) d=$($_.precos.diario) s=$($_.precos.semanal) q=$($_.precos.quinzenal) m=$($_.precos.mensal)" }
   ```
3. Repetir na L01 (EQ-1003 e EQ-1007) e na L03 (EQ-1002 e EQ-1003).

## Resultado esperado (e a fonte: README, SPEC ou changelog)

README, seção "Período e preço": período sem preço cadastrado na loja não é oferecido para aquele equipamento. Se o ERP não tem preço quinzenal, o cliente não consegue escolher quinzenal ali. Na API, `precos` traz `null` e `periodosDisponiveis` lista só os períodos com preço.

A SPEC, critério de aceite 6: pedidos de retirada continuam funcionando exatamente como na v1.

O changelog anuncia outra regra ("períodos sem preço passam a usar a diária"), mas isso não está na SPEC aprovada e contradiz o README. O esperado deste bug é o README.

## Resultado obtido

A v2 oferece o período que a loja não cadastrou. Quando não existe diária, o preço vira R$ 0,00. Quando existe diária, o período vazio copia esse valor.

Medição com a própria loja no cache, logo após reiniciar a v2:

| Loja | Equipamento | Período | v1 | v2 |
|---|---|---|---|---|
| L01 | EQ-1003 | diário | não oferecido | R$ 0,00 |
| L01 | EQ-1007 | quinzenal | não oferecido | R$ 6,50 (diária da L01) |
| L02 | EQ-1003 | diário | não oferecido | R$ 0,00 |
| L02 | EQ-1003 | semanal | não oferecido | R$ 0,00 |
| L02 | EQ-1005 | mensal | não oferecido | R$ 165,00 (diária da L02) |
| L03 | EQ-1002 | quinzenal | não oferecido | R$ 69,90 (diária da L03) |
| L03 | EQ-1003 | diário | não oferecido | R$ 0,00 |

Saída da L02 na v2: `EQ-1003 d=0 s=0 q=66 m=104` e `EQ-1005 d=165 s=660 q=1155 m=165`.
Saída da L03 na v2: `EQ-1002 d=69.9 s=279.6 q=69.9 m=838.8` e `EQ-1003 d=0 s=39 q=59 m=92`.

Na L01, a escora quinzenal a R$ 6,50 fica mais barata que a semanal (R$ 26,00).

## Causa provável

Em `src/catalogo/v2.js`, `completarPrecos` troca período vazio pela diária e, se a diária também não existe, por `0`. `listar` marca os quatro períodos como disponíveis. O changelog chama isso de melhoria. O README manda esconder o período.

## Impacto

São **7 combinações** loja × equipamento × período, de 92 possíveis (a L03 não tem o EQ-1008). Em **4** delas o preço vira R$ 0,00. Nas outras **3**, um período longo sai pelo preço de um dia.

O cliente passa a ver uma opção que a loja não cadastrou. Não fechei pedido com esses 7 casos nesta medição, então não afirmo aqui se o ERP aceita ou recusa o valor. O que está provado é o catálogo.

Comando que lista os períodos vazios na v1:

```powershell
foreach ($l in "L01","L02","L03") {
  $v1 = (Invoke-RestMethod "http://localhost:3001/api/catalogo?loja=$l").itens
  foreach ($i in $v1) {
    foreach ($p in "diario","semanal","quinzenal","mensal") {
      if ($null -eq $i.precos.$p) { "$l $($i.codigo) $p" }
    }
  }
}
```

## Evidência

- L01, catálogo v2: EQ-1003 diário R$ 0,00; EQ-1007 quinzenal R$ 6,50.
- L02, v2 reiniciada e consultada primeiro: EQ-1003 diário e semanal 0; EQ-1005 mensal 165.
- L03, v2 reiniciada e consultada primeiro: EQ-1002 quinzenal 69,90; EQ-1003 diário 0.

## Coberto pela suíte de regressão?

Sim. Em `regressao/tests/api.spec.js`, o teste `[bug-004] período sem preço na L01 não é oferecido`. Passa na v1. Na v2 a falha é esperada. A suíte cobre a L01; as outras lojas ficaram na medição manual do bug.
