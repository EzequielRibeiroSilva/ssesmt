const { DataTypes } = require('sequelize');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');

module.exports = (sequelize) => {
  const Training = sequelize.define('Training', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome do treinamento (ex: Uso Correto de Respiradores)'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Descrição detalhada do treinamento'
    },
    category: {
      type: DataTypes.ENUM('EPI', 'SEGURANCA', 'SAUDE', 'AMBIENTAL', 'OPERACIONAL', 'OUTROS'),
      allowNull: false,
      defaultValue: 'EPI',
      comment: 'Categoria do treinamento'
    },
    defaultValidityMonths: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 12,
      comment: 'Validade padrão em meses (ex: 12 = 1 ano)'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o treinamento está ativo para uso'
    },
    // CAMPO PARA ISOLAMENTO DE DADOS POR EMPRESA
    CompanyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID da empresa proprietária do treinamento'
    },
    // Campos para compliance e auditoria
    requiresCertificate: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o treinamento requer certificado'
    },
    requiresSignature: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Se o treinamento requer assinatura do colaborador'
    },
    normativeReference: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Referência normativa (ex: NR-6, NR-35)'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        fields: ['CompanyId']
      },
      {
        fields: ['category']
      },
      {
        fields: ['isActive']
      },
      {
        name: 'training_company_active_idx',
        fields: ['CompanyId', 'isActive']
      }
    ]
  });

  // Aplicar hooks de criptografia avançada
  encryptionMiddleware.applyHooks(Training, 'Training');

  return Training;
};
