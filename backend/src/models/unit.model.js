const { DataTypes } = require('sequelize');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');
const EncryptionService = require('../services/encryptionService');

module.exports = (sequelize) => {
  const Unit = sequelize.define('Unit', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: false,
      comment: 'Nome da unidade (criptografado)',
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
    cnpj: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      comment: 'CNPJ específico da unidade'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço completo da unidade (criptografado)',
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
    phone: {
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: true,
      comment: 'Telefone da unidade (criptografado)',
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
    // CAMPOS DE CRIPTOGRAFIA AVANÇADA
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome criptografado com novo sistema'
    },
    cnpj_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'CNPJ criptografado com novo sistema'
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
    email_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Email criptografado com novo sistema'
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
    indexes: [
      {
        unique: true,
        fields: ['cnpj']
      },
      {
        fields: ['CompanyId', 'status']
      }
    ]
  });

  // Aplicar hooks de criptografia avançada
  encryptionMiddleware.applyHooks(Unit, 'Unit');

  return Unit;
};
