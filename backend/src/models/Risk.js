const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Risk = sequelize.define('Risk', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 100]
    }
  },
  tipo: {
    type: DataTypes.ENUM('fisico', 'quimico', 'biologico', 'ergonomico', 'psicossocial', 'acidente'),
    allowNull: false,
    validate: {
      isIn: [['fisico', 'quimico', 'biologico', 'ergonomico', 'psicossocial', 'acidente']]
    }
  },
  descricao: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  ativo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'Risks',
  timestamps: true,
  indexes: [
    {
      fields: ['tipo']
    },
    {
      fields: ['ativo']
    },
    {
      fields: ['nome']
    }
  ]
});

  return Risk;
};
