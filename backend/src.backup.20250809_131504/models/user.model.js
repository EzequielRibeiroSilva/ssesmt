const { DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');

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
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('master', 'common', 'auxiliar'),
      allowNull: false,
      defaultValue: 'common'
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // NOVOS CAMPOS PARA SISTEMA MULTI-UNIDADES
    accountType: {
      type: DataTypes.ENUM('simple', 'multi'),
      allowNull: false,
      defaultValue: 'simple',
      comment: 'Tipo de conta: simple (1 unidade) ou multi (múltiplas unidades)'
    },
    unitLimit: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: 'Limite máximo de unidades que o usuário pode criar'
    },
    // CAMPOS PARA SISTEMA DE AUXILIARES
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      },
      comment: 'ID do usuário que criou este auxiliar (apenas para auxiliares)'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Status ativo/inativo do usuário (especialmente para auxiliares)'
    },
    // CAMPOS DE PERFIL DO USUÁRIO
    name: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Nome completo do usuário'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Telefone de contato do usuário'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo do usuário'
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'URL ou caminho da foto de perfil do usuário'
    },
    // ========================================
    // CAMPOS CRIPTOGRAFADOS (SHADOW MODE) - FASE 4
    // ========================================
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome do usuário criptografado (Shadow Mode)'
    },
    name_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por nome'
    },
    phone_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Telefone do usuário criptografado (Shadow Mode)'
    },
    address_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço do usuário criptografado (Shadow Mode)'
    }
  }, {
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        // Hash da senha
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 10);
        }
        // Criptografia de campos sensíveis
        await encryptSensitiveFields(user);
      },
      beforeUpdate: async (user) => {
        // Hash da senha se alterada
        if (user.changed('password')) {
          user.password = await bcrypt.hash(user.password, 10);
        }
        // Criptografia de campos sensíveis
        await encryptSensitiveFields(user);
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
  async function encryptSensitiveFields(user, options = {}) {
    // Só criptografar se o serviço estiver disponível e habilitado
    if (!encryptionService || process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
      console.log('🔓 Criptografia bypassed - modo debug ativo');
      return;
    }

    try {
      // Criptografar nome se foi alterado
      if (user.name && (user.changed && user.changed('name'))) {
        console.log('🔐 Criptografando nome do usuário...');
        user.name_encrypted = encryptionService.encryptField(user.name);
        user.name_search_hash = encryptionService.generateSearchHash(user.name);
      }

      // Criptografar telefone se foi alterado
      if (user.phone && (user.changed && user.changed('phone'))) {
        console.log('🔐 Criptografando telefone do usuário...');
        user.phone_encrypted = encryptionService.encryptField(user.phone);
      }

      // Criptografar endereço se foi alterado
      if (user.address && (user.changed && user.changed('address'))) {
        console.log('🔐 Criptografando endereço do usuário...');
        user.address_encrypted = encryptionService.encryptField(user.address);
      }

    } catch (error) {
      console.error('❌ Erro ao criptografar campos do usuário:', error);
      // Em Shadow Mode, não falhar se a criptografia der erro
      // Apenas logar o erro e continuar
    }
  }

  User.prototype.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  return User;
};