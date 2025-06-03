const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Unit = sequelize.define('Unit', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome da unidade (ex: Loja Centro, Filial Norte)'
    },
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'CNPJ específico da unidade'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo da unidade'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone da unidade'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email da unidade'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    isMainUnit: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se é a unidade principal (matriz)'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['cnpj']
      },
      {
        fields: ['CompanyId', 'status']
      }
    ]
  });

  return Unit;
};
