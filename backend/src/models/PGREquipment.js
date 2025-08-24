const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PGREquipment = sequelize.define('PGREquipment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  pgrId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  equipmentId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUUID: 4
    }
  },
  functionId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUUID: 4
    }
  },
  obrigatorio: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  observacoes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'PGREquipments',
  timestamps: true,
  indexes: [
    {
      fields: ['pgrId']
    },
    {
      fields: ['equipmentId']
    },
    {
      fields: ['functionId']
    },
    {
      fields: ['obrigatorio']
    },
    {
      unique: true,
      fields: ['pgrId', 'equipmentId', 'functionId']
    }
  ]
});

  return PGREquipment;
};
