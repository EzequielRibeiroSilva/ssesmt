const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const KeyRotation = sequelize.define('KeyRotation', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    executedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário que executou a rotação'
    },
    keyType: {
      type: DataTypes.ENUM('jwt', 'encryption', 'both'),
      allowNull: false,
      comment: 'Tipo de chave rotacionada'
    },
    jwtKeyHash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 da nova chave JWT'
    },
    encryptionKeyHash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 da nova chave de criptografia'
    },
    status: {
      type: DataTypes.ENUM('success', 'error', 'rollback'),
      allowNull: false,
      comment: 'Status da operação'
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Mensagem de erro se a operação falhou'
    },
    validationResults: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Resultados das validações realizadas'
    },
    rollbackData: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Dados para rollback em caso de falha'
    },
    executionTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Tempo de execução em milissegundos'
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
      comment: 'IP do usuário que executou a rotação'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User agent do navegador'
    }
  }, {
    timestamps: true,
    tableName: 'KeyRotations',
    indexes: [
      {
        fields: ['executedBy']
      },
      {
        fields: ['status']
      },
      {
        fields: ['keyType']
      },
      {
        fields: ['createdAt']
      }
    ]
  });

  // Associações
  KeyRotation.associate = (models) => {
    KeyRotation.belongsTo(models.User, {
      foreignKey: 'executedBy',
      as: 'executor'
    });
  };

  return KeyRotation;
};
