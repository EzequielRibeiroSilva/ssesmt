const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PGRRisk = sequelize.define('PGRRisk', {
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
  riskId: {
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
  nivelRisco: {
    type: DataTypes.ENUM('baixo', 'medio', 'alto', 'critico'),
    allowNull: true,
    validate: {
      isIn: [['baixo', 'medio', 'alto', 'critico']]
    }
  },
  medidasControle: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'PGRRisks',
  timestamps: true,
  indexes: [
    {
      fields: ['pgrId']
    },
    {
      fields: ['riskId']
    },
    {
      fields: ['functionId']
    },
    {
      fields: ['nivelRisco']
    },
    {
      unique: true,
      fields: ['pgrId', 'riskId', 'functionId']
    }
  ]
});

  return PGRRisk;
};
