# Uso de IA neste desafio

## Ferramentas usadas

Usei o Cursor, com o agente lendo o repositório e rodando comando no terminal. Fui pedindo uma etapa de cada vez: subir a v1 e a v2, comparar as telas, medir o que a API devolvia e só depois escrever os arquivos.

Num momento separado, pedi para configurar automação de navegador no Cursor. Isso não entrou na investigação dos bugs.

## Onde a IA ajudou

Ela me poupou tempo no que é mecânico. No Windows, o comando com `HOJE=...` não funciona no PowerShell, e eu tinha travado nisso. A IA passou a sintaxe certa, `$env:HOJE="2026-11-18"`, e as duas versões subiram.

Também usei para montar os comandos de `Invoke-RestMethod`: catálogo das três lojas, resumo do checkout e a caixa do ERP. Eu rodava, olhava a saída e só então aceitava o número.

Nos arquivos, ela escreveu o primeiro rascunho. Eu li, conferi com o que tinha visto na tela e no terminal, e deixei o que batia com a evidência.

Na suíte, ajudou a separar os testes da v1 e da v2 e a juntar os seletores em `regressao/elementos.js`.

## Prompts que valeram a pena

O que funcionou foi pedir comparação, não opinião.

Pedi o catálogo da v1 e da v2 nas três lojas, não só na Centro. Foi aí que apareceu que Campinas e Ribeirão Preto estavam com preço de outra loja.

Pedi o mesmo pedido nos quatro períodos, depois de garantir que o preço era o da L01. Assim deu para ver que o quinzenal falhava sozinho, pelo nome `QUINZENA`, mesmo com o preço certo.

Na automação, pedi que o teste continuasse cobrando o README. Se a v2 erra, o teste acusa o erro. Não deixei trocar o esperado pelo valor que a v2 devolve.

## Onde a IA errou ou atrapalhou

A IA fechou diagnóstico cedo demais algumas vezes. Eu só percebi porque rodei o comando de novo e olhei a saída.

No começo, ela leu uns preços estranhos da v2 como se a regra fosse "usar a diária". Não era. A v2 estava mostrando o preço da L01 em outra loja. Isso só ficou claro quando comparei as três lojas nas duas versões.

Ela disse que o catálogo tinha 96 combinações. A L03 não tem a lavadora. A conta certa, depois de contar o estoque, foi 92 combinações e 85 preços existentes.

Antes do primeiro pedido quinzenal, ela previu que o ERP ia recusar por preço. A caixa do ERP mostrou outra coisa: `periodo inválido: QUINZENA`.

Ela também achou que o pedido #5 era retirada, porque o total era R$ 98,89. O payload mostrou entrega, com frete zerado. A conta da tela não bastava.

Na primeira contagem, disse que só três combinações saíam a R$ 0,00. Quando medi a L02 com o cache limpo, o andaime também ficou sem semanal, e esse semanal saiu zero.

Na suíte, o primeiro teste do pedido semanal na v2 cobrou o `idPreLocacao` na resposta imediata. A v2 grava esse id depois, em segundo plano. O teste falhou por isso, não porque o ERP tivesse recusado. Corrigi para reler o pedido depois da caixa do ERP.

O teste de tela da L03 passou uma vez sem estar na etapa "Como receber". Sem essa etapa, a opção de entrega nem aparece, e a contagem zero enganou. Na execução seguinte, já na etapa certa, a opção estava lá.

## O que eu não deleguei

O esperado. Tirei do README e da SPEC. Se a v2 respondia outra coisa, o erro era da v2, não um novo comportamento aceito.

A decisão de release. Com o site confirmando pedido que a loja não recebeu, a decisão é NO-GO. Isso eu não deixei a IA suavizar.

E a leitura de cada saída. Quando o número não batia com a hipótese, a hipótese caía.

## Como eu usaria IA no dia a dia deste time

Eu usaria para rascunhar casos a partir da SPEC, e revisaria cada esperado no documento antes de automatizar. O risco é o teste nascer copiando o que o sistema faz hoje.

Também rodaria o teste novo contra a v1. Se não passa na produção atual, o esperado está errado.

E usaria para resumir a caixa do ERP, sem aceitar a causa do bug enquanto eu não tiver o comando que reproduz.
