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
    }
  }, {
    timestamps: true
  });

  return Equipment;
};