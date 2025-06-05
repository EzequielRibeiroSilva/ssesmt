const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Equipment = sequelize.define('Equipment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    ca: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.STRING,
      allowNull: false
    },
    protectionType: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'Não especificado',
      comment: 'Tipo de proteção oferecida pelo EPI (ex: Proteção da cabeça, Proteção auditiva, etc.)'
    },
    // CAMPO PARA ISOLAMENTO DE DADOS POR EMPRESA
    CompanyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID da empresa proprietária do EPI'
    }
  }, {
    timestamps: true
  });

  return Equipment;
};