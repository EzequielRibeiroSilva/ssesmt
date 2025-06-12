const { DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const EncryptionService = require('../services/encryptionService');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');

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
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: true,
      comment: 'Nome completo do usuário (criptografado)',
      set(value) {
        if (value) {
          this.setDataValue('name', EncryptionService.encryptField(value));
        } else {
          this.setDataValue('name', null);
        }
      },
      get() {
        const value = this.getDataValue('name');
        return value ? EncryptionService.decryptField(value) : null;
      }
    },
    phone: {
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: true,
      comment: 'Telefone de contato do usuário (criptografado)',
      set(value) {
        if (value) {
          this.setDataValue('phone', EncryptionService.encryptField(value));
        } else {
          this.setDataValue('phone', null);
        }
      },
      get() {
        const value = this.getDataValue('phone');
        return value ? EncryptionService.decryptField(value) : null;
      }
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo do usuário (criptografado)',
      set(value) {
        if (value) {
          this.setDataValue('address', EncryptionService.encryptField(value));
        } else {
          this.setDataValue('address', null);
        }
      },
      get() {
        const value = this.getDataValue('address');
        return value ? EncryptionService.decryptField(value) : null;
      }
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'URL ou caminho da foto de perfil do usuário'
    },
    // CAMPOS DE CRIPTOGRAFIA AVANÇADA
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome criptografado com novo sistema'
    },
    phone_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Telefone criptografado com novo sistema'
    },
    address_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço criptografado com novo sistema'
    },
    encryption_key_version: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
      comment: 'Versão da chave de criptografia utilizada'
    },
    encryption_enabled: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: 'Indica se os dados estão criptografados'
    },
    last_encryption_update: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Data da última atualização de criptografia'
    }
  }, {
    timestamps: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password')) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      }
    }
  });

  User.prototype.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  // Aplicar hooks de criptografia avançada
  encryptionMiddleware.applyHooks(User, 'User');

  return User;
};