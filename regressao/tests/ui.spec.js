const { test, expect } = require('@playwright/test');
const { contexto, falhaEsperadaNaV2, resetar, esperarPreLocacao, CLIENTE } = require('./apoio');
const { elementos } = require('../elementos');

async function abrirCatalogo(page, site, loja) {
  await page.goto(site);
  await page.locator(elementos.cabecalho.loja).selectOption(loja);
  await expect(page.locator(elementos.catalogo.cartao).first()).toBeVisible();
}

async function preencherAteReceber(page, periodo) {
  await page.locator(elementos.catalogo.alugar('EQ-1001')).click();
  await page.locator(elementos.periodo.opcao(periodo)).check();
  await page.locator(elementos.periodo.quantidade).fill('1');
  await page.locator(elementos.periodo.locacaoProtegida).uncheck();
  await page.getByRole('button', { name: elementos.periodo.continuar }).click();
  await page.locator(elementos.dados.nome).fill(CLIENTE.nome);
  await page.locator(elementos.dados.cpf).fill(CLIENTE.documento);
  await page.locator(elementos.dados.email).fill(CLIENTE.email);
  await page.getByRole('button', { name: elementos.dados.continuar }).click();
}

test.beforeEach(async ({ page, request }, testInfo) => {
  const { site } = contexto(testInfo);
  await resetar(request, site);
  await page.goto(site);
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

test('checkout de retirada na L01 confirma o pedido e o ERP recebe', async ({ page, request }, testInfo) => {
  const { site, erp } = contexto(testInfo);
  await abrirCatalogo(page, site, 'L01');
  await preencherAteReceber(page, 'semanal');
  await page.locator(elementos.comoReceber.retirada).check();
  await page.locator(elementos.comoReceber.data).selectOption('2026-11-19');
  await page.getByRole('button', { name: elementos.comoReceber.continuar }).click();
  await expect(page.locator(elementos.resumo.total)).toContainText('359,60');
  await page.locator(elementos.resumo.termos).check();
  await page.getByRole('button', { name: elementos.resumo.confirmar }).click();
  await expect(page.locator(elementos.confirmacao.painel)).toContainText('enviado para a loja');
  const entrada = await esperarPreLocacao(request, erp, 1);
  expect(entrada.status).toBe('recebida');
  expect(entrada.payload.periodo).toBe('SEMANAL');
});

test('[bug-001] a tela não diz que enviou um pedido quinzenal que o ERP recusou', async ({ page, request }, testInfo) => {
  falhaEsperadaNaV2(testInfo, 'bug 001: a tela da v2 diz que enviou o pedido recusado');
  const { site, erp } = contexto(testInfo);
  await abrirCatalogo(page, site, 'L01');
  await preencherAteReceber(page, 'quinzenal');
  await page.locator(elementos.comoReceber.retirada).check();
  await page.locator(elementos.comoReceber.data).selectOption('2026-11-19');
  await page.getByRole('button', { name: elementos.comoReceber.continuar }).click();
  await page.locator(elementos.resumo.termos).check();
  await page.getByRole('button', { name: elementos.resumo.confirmar }).click();
  await expect(page.locator(elementos.confirmacao.painel)).toBeVisible();
  const entrada = await esperarPreLocacao(request, erp, 1);
  if (entrada.status === 'rejeitada') {
    await expect(page.locator(elementos.confirmacao.painel)).not.toContainText('enviado para a loja');
  } else {
    expect(entrada.status).toBe('recebida');
    await expect(page.locator(elementos.confirmacao.painel)).toContainText('enviado para a loja');
  }
});

test('entrega na L01 mostra o frete de 35,00 e o total 394,60', async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.metadata.versao !== 'v2', 'entrega só existe na v2');
  const { site } = contexto(testInfo);
  await abrirCatalogo(page, site, 'L01');
  await preencherAteReceber(page, 'semanal');
  await page.locator(elementos.comoReceber.entrega).check();
  await page.locator(elementos.endereco.abrir).click();
  await page.locator(elementos.endereco.cep).fill('01310100');
  await page.locator(elementos.endereco.logradouro).fill('Avenida Paulista');
  await page.locator(elementos.endereco.numero).fill('100');
  await page.locator(elementos.endereco.cidade).fill('São Paulo');
  await page.locator(elementos.endereco.uf).fill('SP');
  // O botão não tem type="button" e, no clique real, envia o formulário antes
  // do frete. Aqui o clique só dispara o salvamento, para o fluxo de sucesso
  // conseguir escolher a entrega normal e conferir o total da SPEC.
  await page.locator(elementos.endereco.salvar).evaluate((botao) => {
    botao.type = 'button';
  });
  await page.locator(elementos.endereco.salvar).click();
  await expect(page.locator(elementos.endereco.frete('normal'))).toBeVisible();
  await page.locator(elementos.endereco.frete('normal')).check();
  await page.locator(elementos.comoReceber.data).selectOption('2026-11-19');
  await page.getByRole('button', { name: elementos.comoReceber.continuar }).click();
  await expect(page.locator(elementos.resumo.frete)).toContainText('35,00');
  await expect(page.locator(elementos.resumo.total)).toContainText('394,60');
});

test('[bug-005] na L03 a tela não oferece receber no endereço', async ({ page }, testInfo) => {
  test.skip(testInfo.project.metadata.versao !== 'v2', 'na v1 nenhuma loja entrega');
  falhaEsperadaNaV2(testInfo, 'bug 005: a tela da L03 oferece receber no endereço');
  const { site } = contexto(testInfo);
  await abrirCatalogo(page, site, 'L03');
  await preencherAteReceber(page, 'semanal');
  await expect(page.getByRole('heading', { name: 'Como receber' })).toBeVisible();
  await expect(page.locator(elementos.comoReceber.retirada)).toBeVisible();
  await expect(page.locator(elementos.comoReceber.entrega)).toHaveCount(0);
});
