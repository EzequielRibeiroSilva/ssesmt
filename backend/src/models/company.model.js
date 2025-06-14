const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Company = sequelize.define('Company', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome da empresa'
    },
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // Campos adicionais para dados da empresa
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone da empresa'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço da empresa'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email da empresa'
    }
  }, {
    timestamps: true
  });

  return Company;
};