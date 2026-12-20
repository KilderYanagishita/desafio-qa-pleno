const { test } = require('@playwright/test');

const CHAVE = 'chave-local-desafio';

const CLIENTE = {
  nome: 'Teste QA',
  documento: '12345678901',
  email: 'qa@exemplo.com',
};

// Na v2 o bug ainda existe: o teste cobra o comportamento certo e o Playwright
// registra a falha como esperada. Na v1 o mesmo teste precisa passar de verdade.
function falhaEsperadaNaV2(testInfo, motivo) {
  test.fail(testInfo.project.metadata.versao === 'v2', motivo);
}

function contexto(testInfo) {
  const versao = testInfo.project.metadata.versao;
  const site = versao === 'v1' ? 'http://localhost:3001' : 'http://localhost:3002';
  const erp = testInfo.project.metadata.erp;
  return { versao, site, erp };
}

async function resetar(request, site) {
  const resposta = await request.post(`${site}/_reset`);
  if (!resposta.ok()) throw new Error(`reset falhou: ${resposta.status()}`);
}

async function catalogo(request, site, loja) {
  const resposta = await request.get(`${site}/api/catalogo?loja=${loja}`);
  if (!resposta.ok()) throw new Error(`catalogo ${loja} falhou: ${resposta.status()}`);
  return resposta.json();
}

async function preLocacoes(request, erp) {
  const resposta = await request.get(`${erp}/v1/pre-locacoes`, {
    headers: { 'x-api-key': CHAVE },
  });
  if (!resposta.ok()) throw new Error(`caixa do ERP falhou: ${resposta.status()}`);
  return resposta.json();
}

async function esperarPreLocacao(request, erp, idPedido) {
  const limite = Date.now() + 5000;
  while (Date.now() < limite) {
    const caixa = await preLocacoes(request, erp);
    const item = caixa.itens.find((entrada) => entrada.payload && entrada.payload.idPedidoSite === idPedido);
    if (item) return item;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`ERP não registrou o pedido ${idPedido}`);
}

function pedidoBase(extra) {
  return {
    loja: 'L01',
    codigo: 'EQ-1001',
    quantidade: 1,
    periodo: 'semanal',
    locacaoProtegida: false,
    modalidade: 'RETIRADA',
    cliente: CLIENTE,
    dataProgramada: '2026-11-19',
    aceiteTermos: true,
    ...extra,
  };
}

module.exports = {
  CLIENTE,
  falhaEsperadaNaV2,
  contexto,
  resetar,
  catalogo,
  esperarPreLocacao,
  pedidoBase,
};
