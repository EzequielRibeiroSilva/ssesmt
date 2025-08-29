'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const defaultExamTypes = [
      {
        nome: 'Clínico Ocupacional',
        descricao: 'Exame clínico geral obrigatório para todos os tipos de ASO',
        categoria: 'clinico',
        obrigatorio: true,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'retorno_trabalho', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Audiometria',
        descricao: 'Exame para avaliação da capacidade auditiva, obrigatório para exposição a ruído',
        categoria: 'complementar',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Espirometria',
        descricao: 'Exame da função pulmonar, obrigatório para exposição a poeiras e gases',
        categoria: 'complementar',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Eletrocardiograma',
        descricao: 'Exame do sistema cardiovascular',
        categoria: 'complementar',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Acuidade Visual',
        descricao: 'Exame oftalmológico para avaliação da visão',
        categoria: 'complementar',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Hemograma Completo',
        descricao: 'Exame laboratorial para avaliação do sangue',
        categoria: 'laboratorial',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Glicemia de Jejum',
        descricao: 'Exame laboratorial para dosagem de glicose',
        categoria: 'laboratorial',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Raio-X de Tórax',
        descricao: 'Exame radiológico do tórax',
        categoria: 'complementar',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Exame Toxicológico',
        descricao: 'Exame para detecção de substâncias tóxicas',
        categoria: 'laboratorial',
        obrigatorio: false,
        periodicidadePadrao: 'conforme_risco',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        nome: 'Avaliação Psicológica',
        descricao: 'Avaliação psicológica ocupacional',
        categoria: 'psicologico',
        obrigatorio: false,
        periodicidadePadrao: 'anual',
        tiposASOAplicaveis: JSON.stringify(['admissional', 'periodico', 'mudanca_funcao', 'demissional']),
        ativo: true,
        customizado: false,
        companyId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('ExamTypes', defaultExamTypes);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('ExamTypes', {
      customizado: false
    });
  }
};
