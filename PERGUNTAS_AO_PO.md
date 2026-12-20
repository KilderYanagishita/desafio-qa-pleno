# Perguntas ao Product Owner

## Perguntas em aberto

### 1. O frete entra na base da Locação Protegida?

**Onde apareceu:** README, seção "Locação Protegida"; SPEC, seção 2.5; tela da v2, etapa do período; `POST /api/checkout/resumo`.

**O que está ambíguo:**
O README diz: "Valor da Locação Protegida = percentual × subtotal dos equipamentos."
A SPEC diz: "A Locação Protegida continua sendo calculada sobre o valor da locação, como hoje."
"Como hoje" aponta para a regra do README. "Valor da locação" pode ser lido como o total do pedido, com o frete.

**O que a v1 faz hoje:** calcula o percentual só sobre o subtotal dos equipamentos. Na v1 não existe frete.

**O que a v2 faz:** no resumo da L01, Betoneira semanal, quantidade 1, com proteção e entrega normal, a Locação Protegida saiu R$ 39,46 e o total R$ 434,06. Isso é 10% de (359,60 + 35,00). Pelo README, seria R$ 35,96 e o total R$ 430,56.

**Por que isso importa:** a diferença neste pedido é R$ 3,50, igual a 10% do frete. Com entrega rápida na L01 (R$ 60,00) e o mesmo percentual, seria R$ 6,00. O percentual muda por equipamento e loja. O ERP aceitou o pedido com R$ 39,46, então a cobrança a mais chega à loja.

**Interpretação que adotei enquanto não há resposta:** o esperado é o README, porque a SPEC diz "como hoje" e hoje a base é o subtotal dos equipamentos. O bug 006 registra essa diferença. Se o PO responder que o frete entra na base, o bug 006 deixa de ser defeito e vira comportamento aceito. A tela da v2, que fala em "valor da locação", passaria a estar alinhada com o produto.

**Bloqueia o go/no-go?** Não. Mesmo que o PO aceite a base com frete, a v2 continua com pedido confirmado sem a loja receber, período quinzenal recusado e preço de outra loja. A decisão não depende desta resposta.

---

### 2. O texto da tela deve falar em "valor dos equipamentos" ou "valor da locação"?

**Onde apareceu:** etapa do período. Na v1: "Locação Protegida (+10% sobre o valor dos equipamentos)". Na v2: "Locação Protegida (+10% sobre o valor da locação)".

**O que está ambíguo:** o texto da v2 acompanha a frase da SPEC. O texto da v1 acompanha o README. Não está definido qual frase o cliente deve ler.

**O que a v1 faz hoje:** mostra "valor dos equipamentos", e o cálculo usa só o equipamento.

**O que a v2 faz:** mostra "valor da locação", e o cálculo inclui o frete quando há entrega.

**Por que isso importa:** o cliente lê 10% e, no pedido medido, paga R$ 39,46 em vez de R$ 35,96. O texto e a conta precisam dizer a mesma coisa.

**Interpretação que adotei enquanto não há resposta:** tratei a diferença de texto como sintoma do bug 006, não como um bug separado. Se o PO mantiver a base só no equipamento, o texto da v2 também precisa voltar a falar em equipamentos.

**Bloqueia o go/no-go?** Não.

---

## Decisões que tomei sem perguntar

| Ponto | Interpretação adotada | Por quê |
|---|---|---|
| Frete padrão na L03 (R$ 20,00 e R$ 40,00) | A L03 não deve oferecer entrega | A SPEC, seção 2.3, e o critério de aceite 4 são explícitos. O changelog contradiz a SPEC aprovada, e isso não vira regra nova sem o produto mudar o aceite |
| Período sem preço | Não deve ser oferecido | O README é explícito. O critério de aceite 6 manda a retirada continuar como na v1 |
| Feriado 20/11 | Não é dia útil | A tabela do README inclui Consciência Negra em 2026 e 2027 |
| Nome do período no ERP | `QUINZENAL`, não `QUINZENA` | O contrato do README lista `DIARIO`, `SEMANAL`, `QUINZENAL` e `MENSAL`. A SPEC diz que o restante do contrato não muda |
| Pedido recusado pelo ERP | O site deve mostrar falha, não "enviado para a loja" | O README diz que nunca confirmamos um pedido que a loja não recebeu |
| Preço de outra loja | Cada loja usa a própria tabela | O README diz que catálogo, preço e estoque são sempre da loja escolhida |

O `taxaEntrega: 0` de um pedido de entrega na L03 não se repetiu quando o frete foi escolhido de novo. Nesse segundo pedido a taxa chegou ao ERP. Não registrei isso como bug e não levei ao PO: não consegui reproduzir.
