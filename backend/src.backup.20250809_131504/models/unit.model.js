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
  const Unit = sequelize.define('Unit', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome da unidade'
    },
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'CNPJ específico da unidade'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo da unidade'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone da unidade'
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email da unidade'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    isMainUnit: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se é a unidade principal (matriz)'
    },
    // ========================================
    // CAMPOS CRIPTOGRAFADOS (SHADOW MODE) - FASE 4
    // ========================================
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome da unidade criptografado (Shadow Mode)'
    },
    name_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por nome'
    },
    cnpj_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'CNPJ da unidade criptografado (Shadow Mode)'
    },
    cnpj_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por CNPJ'
    },
    phone_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Telefone da unidade criptografado (Shadow Mode)'
    },
    address_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço da unidade criptografado (Shadow Mode)'
    },
    email_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Email da unidade criptografado (Shadow Mode)'
    }
  }, {
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['cnpj']
      },
      {
        fields: ['CompanyId', 'status']
      }
    ],
    hooks: {
      // ========================================
      // HOOKS DE CRIPTOGRAFIA (SHADOW MODE)
      // ========================================
      beforeCreate: async (unit, options) => {
        await encryptSensitiveFields(unit, options);
      },

      beforeUpdate: async (unit, options) => {
        await encryptSensitiveFields(unit, options);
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
  async function encryptSensitiveFields(unit, options = {}) {
    // Só criptografar se o serviço estiver disponível e habilitado
    if (!encryptionService || process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
      console.log('🔓 Criptografia bypassed - modo debug ativo');
      return;
    }

    try {
      // Criptografar nome se foi alterado
      if (unit.name && (unit.changed && unit.changed('name'))) {
        console.log('🔐 Criptografando nome da unidade...');
        unit.name_encrypted = encryptionService.encryptField(unit.name);
        unit.name_search_hash = encryptionService.generateSearchHash(unit.name);
      }

      // Criptografar CNPJ se foi alterado
      if (unit.cnpj && (unit.changed && unit.changed('cnpj'))) {
        console.log('🔐 Criptografando CNPJ da unidade...');
        unit.cnpj_encrypted = encryptionService.encryptField(unit.cnpj);
        unit.cnpj_search_hash = encryptionService.generateSearchHash(unit.cnpj);
      }

      // Criptografar telefone se foi alterado
      if (unit.phone && (unit.changed && unit.changed('phone'))) {
        console.log('🔐 Criptografando telefone da unidade...');
        unit.phone_encrypted = encryptionService.encryptField(unit.phone);
      }

      // Criptografar endereço se foi alterado
      if (unit.address && (unit.changed && unit.changed('address'))) {
        console.log('🔐 Criptografando endereço da unidade...');
        unit.address_encrypted = encryptionService.encryptField(unit.address);
      }

      // Criptografar email se foi alterado
      if (unit.email && (unit.changed && unit.changed('email'))) {
        console.log('🔐 Criptografando email da unidade...');
        unit.email_encrypted = encryptionService.encryptField(unit.email);
      }

    } catch (error) {
      console.error('❌ Erro ao criptografar campos da unidade:', error);
      // Em Shadow Mode, não falhar se a criptografia der erro
      // Apenas logar o erro e continuar
    }
  }

  return Unit;
};
