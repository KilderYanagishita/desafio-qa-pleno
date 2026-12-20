const { test, expect } = require('@playwright/test');
const { contexto, falhaEsperadaNaV2, resetar, catalogo, esperarPreLocacao, pedidoBase } = require('./apoio');

test.beforeEach(async ({ request }, testInfo) => {
  test.skip(testInfo.project.metadata.versao !== 'v2', 'entrega só existe na v2');
  const { site } = contexto(testInfo);
  await resetar(request, site);
});

test('L01, entrega normal, sem proteção: total 394,60 e ERP recebe taxa 35', async ({ request }, testInfo) => {
  const { site, erp } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const criado = await request.post(`${site}/api/pedidos`, {
    data: pedidoBase({
      modalidade: 'ENTREGA',
      freteId: 'normal',
      endereco: {
        cep: '01310100',
        logradouro: 'Avenida Paulista',
        numero: '100',
        cidade: 'São Paulo',
        uf: 'SP',
      },
    }),
  });
  expect(criado.status()).toBe(201);
  const pedido = await criado.json();
  expect(pedido.taxaEntrega).toBe(35);
  expect(pedido.total).toBe(394.6);
  const entrada = await esperarPreLocacao(request, erp, pedido.id);
  expect(entrada.status).toBe('recebida');
  expect(entrada.payload.modalidade).toBe('ENTREGA');
  expect(entrada.payload.taxaEntrega).toBe(35);
  expect(entrada.payload.valorTotal).toBe(394.6);
  expect(entrada.payload.endereco.cep).toBe('01310100');
});

test('[bug-005] L03 não oferece entrega', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 005: a L03 oferece entrega na v2');
  const { site } = contexto(testInfo);
  const lojas = await (await request.get(`${site}/api/lojas`)).json();
  const l03 = lojas.itens.find((loja) => loja.codLoja === 'L03');
  expect(l03.entrega).toBe(false);
});

test('[bug-006] Locação Protegida da entrega não inclui o frete', async ({ request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 006: a v2 calcula a proteção sobre o frete');
  const { site } = contexto(testInfo);
  await catalogo(request, site, 'L01');
  const resposta = await request.post(`${site}/api/checkout/resumo`, {
    data: {
      loja: 'L01',
      codigo: 'EQ-1001',
      quantidade: 1,
      periodo: 'semanal',
      locacaoProtegida: true,
      modalidade: 'ENTREGA',
      freteId: 'normal',
    },
  });
  const resumo = await resposta.json();
  expect(resumo.subtotalEquipamentos).toBe(359.6);
  expect(resumo.taxaEntrega).toBe(35);
  expect(resumo.valorLocacaoProtegida).toBe(35.96);
  expect(resumo.total).toBe(430.56);
});
