// Seletores da tela da Locação Online.
// Os testes de interface leem daqui. Se um id, nome ou texto mudar no HTML,
// a alteração fica neste arquivo, não espalhada nos testes.
//
// v1 e v2 compartilham a maior parte dos elementos. O que só existe na v2
// está marcado no comentário do grupo.

const elementos = {
  cabecalho: {
    versao: '#versao',
    loja: '#loja',
    resetar: '#resetar',
  },

  catalogo: {
    cartao: '.cartao',
    cartaoPorCodigo: (codigo) => `.cartao[data-codigo="${codigo}"]`,
    alugar: (codigo) => `.cartao[data-codigo="${codigo}"] button`,
    estoque: (codigo) => `.cartao[data-codigo="${codigo}"] .estoque`,
  },

  periodo: {
    formulario: '#form-periodo',
    opcao: (periodo) => `input[name="periodo"][value="${periodo}"]`,
    quantidade: '#quantidade',
    locacaoProtegida: '#locacao-protegida',
    erro: '#erro',
    continuar: 'Continuar',
  },

  dados: {
    formulario: '#form-dados',
    nome: '#nome',
    cpf: '#cpf',
    email: '#email',
    erro: '#erro',
    continuar: 'Continuar',
  },

  comoReceber: {
    formulario: '#form-receber',
    retirada: 'input[name="modalidade"][value="RETIRADA"]',
    // Só a v2 oferece entrega. Na L03 a SPEC diz que esta opção não aparece.
    entrega: 'input[name="modalidade"][value="ENTREGA"]',
    data: '#data',
    erro: '#erro',
    continuar: 'Continuar',
  },

  // Endereço e frete existem só na v2.
  endereco: {
    abrir: '#abrir-endereco',
    modal: '#modal-endereco',
    cep: '#cep',
    logradouro: '#logradouro',
    numero: '#numero',
    cidade: '#cidade',
    uf: '#uf',
    salvar: '#salvar-endereco',
    cancelar: '#cancelar-endereco',
    erro: '#erro-endereco',
    frete: (id) => `input[name="frete"][value="${id}"]`,
  },

  resumo: {
    formulario: '#form-resumo',
    equipamentos: '#valor-equipamentos',
    locacaoProtegida: '#valor-lp',
    frete: '#valor-frete',
    total: '#valor-total',
    termos: '#termos',
    erro: '#erro',
    confirmar: 'Confirmar locação',
  },

  confirmacao: {
    painel: '#confirmacao',
  },
};

module.exports = { elementos };
