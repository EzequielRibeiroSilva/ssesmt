const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PGRFunction = sequelize.define('PGRFunction', {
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
  functionId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUUID: 4
    }
  },
  sectorId: {
    type: DataTypes.UUID,
    allowNull: false,
    validate: {
      notEmpty: true,
      isUUID: 4
    }
  },
  numeroColaboradores: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  }
}, {
  tableName: 'PGRFunctions',
  timestamps: true,
  indexes: [
    {
      fields: ['pgrId']
    },
    {
      fields: ['functionId']
    },
    {
      fields: ['sectorId']
    },
    {
      unique: true,
      fields: ['pgrId', 'functionId', 'sectorId']
    }
  ]
});

  return PGRFunction;
};
