const { test, expect } = require('@playwright/test');
const {
  contexto,
  falhaEsperadaNaV2,
  resetar,
  catalogo,
  esperarPreLocacao,
  pedidoBase,
} = require('./apoio');

test.beforeEach(async ({ request }, testInfo) => {
  const { site } = contexto(testInfo);
  await resetar(request, site);
});

test('resumo do exemplo do README: L01, betoneira, quinzenal, com proteção, total 692,23', async ({ request }, testInfo) => {
  const { site } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const resposta = await request.post(`${site}/api/checkout/resumo`, {
    data: {
      loja: 'L01',
      codigo: 'EQ-1001',
      quantidade: 1,
      periodo: 'quinzenal',
      locacaoProtegida: true,
      modalidade: 'RETIRADA',
    },
  });
  expect(resposta.ok()).toBeTruthy();
  const resumo = await resposta.json();
  expect(resumo.subtotalEquipamentos).toBe(629.3);
  expect(resumo.valorLocacaoProtegida).toBe(62.93);
  expect(resumo.total).toBe(692.23);
});

test('pedido semanal da L01 chega ao ERP como SEMANAL e recebida', async ({ request }, testInfo) => {
  const { site, erp } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const criado = await request.post(`${site}/api/pedidos`, { data: pedidoBase() });
  expect(criado.status()).toBe(201);
  const pedido = await criado.json();
  const entrada = await esperarPreLocacao(request, erp, pedido.id);
  expect(entrada.payload.periodo).toBe('SEMANAL');
  expect(entrada.status).toBe('recebida');
  const detalhe = await (await request.get(`${site}/api/pedidos/${pedido.id}`)).json();
  expect(detalhe.status).toBe('enviado_loja');
  expect(detalhe.integracao.idPreLocacao).toBeTruthy();
});

test('[bug-002] pedido quinzenal chega ao ERP como QUINZENAL e recebida', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 002: a v2 envia QUINZENA');
  const { site, erp } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const criado = await request.post(`${site}/api/pedidos`, {
    data: pedidoBase({ periodo: 'quinzenal' }),
  });
  expect(criado.status()).toBe(201);
  const pedido = await criado.json();
  const entrada = await esperarPreLocacao(request, erp, pedido.id);
  expect(entrada.payload.periodo).toBe('QUINZENAL');
  expect(entrada.status).toBe('recebida');
});

test('[bug-001] se o ERP recusa, o site não marca o pedido como enviado', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 001: a v2 confirma pedido recusado');
  const { site, erp } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const criado = await request.post(`${site}/api/pedidos`, {
    data: pedidoBase({ periodo: 'quinzenal' }),
  });
  const pedido = await criado.json();
  const entrada = await esperarPreLocacao(request, erp, pedido.id);
  const detalhe = await (await request.get(`${site}/api/pedidos/${pedido.id}`)).json();
  if (entrada.status === 'rejeitada') {
    expect(detalhe.status).toBe('falha_integracao');
    expect(detalhe.integracao.erro).toBeTruthy();
  } else {
    expect(entrada.status).toBe('recebida');
    expect(detalhe.status).toBe('enviado_loja');
  }
});

test('[bug-003] preço da L01 continua o da L01 depois de consultar a L03', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 003: o cache da v2 mistura lojas');
  const { site } = contexto(testInfo);
  const v1 = await catalogo(request, 'http://localhost:3001', 'L01');
  await catalogo(request, site, 'L03');
  const atual = await catalogo(request, site, 'L01');
  const esperado = v1.itens.find((item) => item.codigo === 'EQ-1001').precos.semanal;
  const obtido = atual.itens.find((item) => item.codigo === 'EQ-1001').precos.semanal;
  expect(esperado).toBe(359.6);
  expect(obtido).toBe(esperado);
});

test('[bug-004] período sem preço na L01 não é oferecido', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 004: a v2 oferece período sem preço');
  const { site } = contexto(testInfo);
  const dados = await catalogo(request, site, 'L01');
  const andaime = dados.itens.find((item) => item.codigo === 'EQ-1003');
  const escora = dados.itens.find((item) => item.codigo === 'EQ-1007');
  expect(andaime.precos.diario).toBeNull();
  expect(andaime.periodosDisponiveis).not.toContain('diario');
  expect(escora.precos.quinzenal).toBeNull();
  expect(escora.periodosDisponiveis).not.toContain('quinzenal');
});

test('[bug-007] 20/11/2026 não entra nas datas e a janela termina em 25/11', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 007: a v2 oferece o feriado 20/11');
  const { site } = contexto(testInfo);
  const resposta = await request.get(`${site}/api/checkout/datas`);
  const corpo = await resposta.json();
  expect(corpo.hoje).toBe('2026-11-18');
  expect(corpo.datas).toEqual(['2026-11-19', '2026-11-23', '2026-11-24', '2026-11-25']);
});

test('estoque da L02 é o da própria loja', async ({ request }, testInfo) => {
  const { site } = contexto(testInfo);
  const dados = await catalogo(request, site, 'L02');
  const lavadora = dados.itens.find((item) => item.codigo === 'EQ-1008');
  expect(lavadora.estoque).toBe(0);
  expect(lavadora.disponivel).toBe(false);
});
