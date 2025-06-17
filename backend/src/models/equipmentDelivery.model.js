const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const EquipmentDelivery = sequelize.define('EquipmentDelivery', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    deliveryDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data de entrega - pode ser null para devoluções onde será preenchida automaticamente'
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    nextReplacement: {
      type: DataTypes.DATE,
      allowNull: true
    },
    returnDate: {
      type: DataTypes.DATE,
      allowNull: true
    },
    expirationDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data de validade do EPI'
    },
    signature: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: 'Código de verificação da confirmação digital ou null se aguardando confirmação'
    },
    deliveryType: {
      type: DataTypes.ENUM('entrega', 'devolucao'),
      allowNull: false
    },
    registeredBy: {
      type: DataTypes.UUID,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pendente', 'resolvido'),
      allowNull: false,
      defaultValue: 'pendente'
    }
  }, {
    timestamps: true
  });

  return EquipmentDelivery;
};