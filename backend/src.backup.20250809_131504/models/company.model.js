const { DataTypes } = require('sequelize');

// Importar serviço de criptografia apenas se estiver habilitado
let encryptionService = null;
try {
  if (process.env.ENCRYPTION_ENABLED === 'true') {
    encryptionService = require('../services/encryptionService');
  }
} catch (error) {
  console.warn('⚠️ Serviço de criptografia não disponível:', error.message);
}

module.exports = (sequelize) => {
  const Company = sequelize.define('Company', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome da empresa'
    },
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // Campos adicionais para dados da empresa
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone da empresa'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço da empresa'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email da empresa'
    },
    // ========================================
    // CAMPOS CRIPTOGRAFADOS (SHADOW MODE) - FASE 4
    // ========================================
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome da empresa criptografado (Shadow Mode)'
    },
    name_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por nome'
    },
    cnpj_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'CNPJ da empresa criptografado (Shadow Mode)'
    },
    cnpj_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por CNPJ'
    },
    phone_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Telefone da empresa criptografado (Shadow Mode)'
    },
    address_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço da empresa criptografado (Shadow Mode)'
    },
    email_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Email da empresa criptografado (Shadow Mode)'
    }
  }, {
    timestamps: true,
    hooks: {
      // ========================================
      // HOOKS DE CRIPTOGRAFIA (SHADOW MODE)
      // ========================================
      beforeCreate: async (company, options) => {
        await encryptSensitiveFields(company, options);
      },

      beforeUpdate: async (company, options) => {
        await encryptSensitiveFields(company, options);
      }
    }
  });

  // ========================================
  // FUNÇÕES AUXILIARES DE CRIPTOGRAFIA
  // ========================================

  /**
   * Criptografar campos sensíveis em Shadow Mode
   * IMPORTANTE: Mantém campos originais intactos
   */
  async function encryptSensitiveFields(company, options = {}) {
    // Só criptografar se o serviço estiver disponível e habilitado
    if (!encryptionService || process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
      console.log('🔓 Criptografia bypassed - modo debug ativo');
      return;
    }

    try {
      // Criptografar nome se foi alterado
      if (company.name && (company.changed && company.changed('name'))) {
        console.log('🔐 Criptografando nome da empresa...');
        company.name_encrypted = encryptionService.encryptField(company.name);
        company.name_search_hash = encryptionService.generateSearchHash(company.name);
      }

      // Criptografar CNPJ se foi alterado
      if (company.cnpj && (company.changed && company.changed('cnpj'))) {
        console.log('🔐 Criptografando CNPJ da empresa...');
        company.cnpj_encrypted = encryptionService.encryptField(company.cnpj);
        company.cnpj_search_hash = encryptionService.generateSearchHash(company.cnpj);
      }

      // Criptografar telefone se foi alterado
      if (company.phone && (company.changed && company.changed('phone'))) {
        console.log('🔐 Criptografando telefone da empresa...');
        company.phone_encrypted = encryptionService.encryptField(company.phone);
      }

      // Criptografar endereço se foi alterado
      if (company.address && (company.changed && company.changed('address'))) {
        console.log('🔐 Criptografando endereço da empresa...');
        company.address_encrypted = encryptionService.encryptField(company.address);
      }

      // Criptografar email se foi alterado
      if (company.email && (company.changed && company.changed('email'))) {
        console.log('🔐 Criptografando email da empresa...');
        company.email_encrypted = encryptionService.encryptField(company.email);
      }

    } catch (error) {
      console.error('❌ Erro ao criptografar campos da empresa:', error);
      // Em Shadow Mode, não falhar se a criptografia der erro
      // Apenas logar o erro e continuar
    }
  }

  return Company;
};