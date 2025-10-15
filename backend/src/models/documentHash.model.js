const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const DocumentHash = sequelize.define('DocumentHash', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
      comment: 'ID único do hash do documento'
    },
    hash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      comment: 'Hash SHA-256 do documento original (antes da assinatura)',
      validate: {
        len: [64, 64], // SHA-256 sempre tem 64 caracteres em hex
        isAlphanumeric: true
      }
    },
    documentType: {
      type: DataTypes.ENUM('EPI_FORM', 'TRAINING_CERTIFICATE', 'ASO_REPORT', 'PGR_DOCUMENT', 'PCMSO_DOCUMENT', 'OTHER'),
      allowNull: false,
      comment: 'Tipo do documento para categorização'
    },
    employeeId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID do funcionário relacionado ao documento',
      references: {
        model: 'Employees',
        key: 'id'
      }
    },
    companyId: {
      type: DataTypes.UUID,
      allowNull: false,
      comment: 'ID da empresa proprietária do documento',
      references: {
        model: 'Companies',
        key: 'id'
      }
    },
    fileName: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Nome original do arquivo PDF',
      validate: {
        len: [0, 255]
      }
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Tamanho do arquivo em bytes',
      validate: {
        min: 0,
        max: 100 * 1024 * 1024 // Máximo 100MB
      }
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Metadados adicionais do documento (JSON)',
      defaultValue: {}
    },
    validationCode: {
      type: DataTypes.STRING(32),
      allowNull: true,
      unique: true,
      comment: 'Código público para validação do documento'
    },
    signedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data e hora da assinatura digital'
    },
    signerInfo: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Informações do certificado usado na assinatura',
      defaultValue: {}
    },
    isValid: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Indica se o documento ainda é válido'
    }
  }, {
    timestamps: true,
    tableName: 'DocumentHashes',
    comment: 'Tabela para armazenamento de hashes de documentos assinados digitalmente',
    
    indexes: [
      {
        fields: ['hash'],
        unique: true,
        name: 'document_hashes_hash_unique'
      },
      {
        fields: ['validationCode'],
        unique: true,
        name: 'document_hashes_validation_code_unique'
      },
      {
        fields: ['employeeId'],
        name: 'document_hashes_employee_id_idx'
      },
      {
        fields: ['companyId'],
        name: 'document_hashes_company_id_idx'
      },
      {
        fields: ['documentType'],
        name: 'document_hashes_document_type_idx'
      },
      {
        fields: ['createdAt'],
        name: 'document_hashes_created_at_idx'
      },
      {
        fields: ['isValid'],
        name: 'document_hashes_is_valid_idx'
      },
      {
        fields: ['documentType', 'isValid', 'createdAt'],
        name: 'document_hashes_validation_composite_idx'
      }
    ],

    hooks: {
      beforeCreate: async (documentHash, options) => {
        // Gerar código de validação se não fornecido
        if (!documentHash.validationCode) {
          const crypto = require('crypto');
          documentHash.validationCode = crypto.randomBytes(16).toString('hex');
        }
        
        // Definir data de assinatura se não fornecida
        if (!documentHash.signedAt) {
          documentHash.signedAt = new Date();
        }
      },
      
      beforeUpdate: (documentHash, options) => {
        // Atualizar timestamp de assinatura se hash mudou
        if (documentHash.changed('hash')) {
          documentHash.signedAt = new Date();
        }
      }
    },

    // Métodos de instância
    instanceMethods: {
      /**
       * Gera URL pública para validação do documento
       */
      getValidationUrl() {
        const baseUrl = process.env.APP_URL || 'http://localhost:5173';
        return `${baseUrl}/validar/${this.validationCode}`;
      },

      /**
       * Verifica se o documento ainda está dentro do prazo de validade
       */
      isWithinValidityPeriod(validityDays = 365) {
        if (!this.signedAt) return false;
        
        const now = new Date();
        const signedDate = new Date(this.signedAt);
        const diffInDays = Math.floor((now - signedDate) / (1000 * 60 * 60 * 24));
        
        return diffInDays <= validityDays;
      }
    },

    // Métodos de classe
    classMethods: {
      /**
       * Busca documentos por funcionário
       */
      async findByEmployee(employeeId, options = {}) {
        return this.findAll({
          where: { employeeId, isValid: true },
          order: [['createdAt', 'DESC']],
          ...options
        });
      },

      /**
       * Busca documentos por empresa
       */
      async findByCompany(companyId, options = {}) {
        return this.findAll({
          where: { companyId, isValid: true },
          order: [['createdAt', 'DESC']],
          ...options
        });
      }
    }
  });

  return DocumentHash;
};
