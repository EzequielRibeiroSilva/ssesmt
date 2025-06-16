const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Employee = sequelize.define('Employee', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome do colaborador'
    },
    matricula: {
      type: DataTypes.STRING,
      allowNull: false
    },
    setor: {
      type: DataTypes.STRING,
      allowNull: false
    },
    funcao: {
      type: DataTypes.STRING,
      allowNull: false
    },
    admissao: {
      type: DataTypes.DATE,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('ativo', 'afastado', 'desligado'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // NOVO CAMPO PARA SISTEMA MULTI-UNIDADES
    UnitId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional para manter compatibilidade durante migração
      comment: 'ID da unidade à qual o colaborador pertence'
    },
    // NOVO CAMPO PARA SISTEMA DE FUNÇÕES
    functionId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional - colaborador pode não ter função específica
      comment: 'ID da função estruturada do colaborador'
    },
    // NOVO CAMPO PARA SISTEMA DE SETORES
    sectorId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional - colaborador pode não ter setor específico
      comment: 'ID do setor estruturado do colaborador'
    },
    // NOVO CAMPO PARA IDENTIFICAR PCD
    isPcd: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se o colaborador é Pessoa com Deficiência (PCD)'
    },
    // Campos adicionais para dados pessoais
    cpf: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'CPF do colaborador'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone do colaborador'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço do colaborador'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email do colaborador'
    }
  }, {
    timestamps: true
  });

  // Associações são definidas no index.js para evitar duplicação

  return Employee;
};