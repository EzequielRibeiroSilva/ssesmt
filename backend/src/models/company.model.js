const { DataTypes } = require('sequelize');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');
const EncryptionService = require('../services/encryptionService');

module.exports = (sequelize) => {
  const Company = sequelize.define('Company', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: false,
      comment: 'Nome da empresa (criptografado)',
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
      unique: true
    },
    status: {
      type: DataTypes.ENUM('ativo', 'inativo'),
      allowNull: false,
      defaultValue: 'ativo'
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
    timestamps: true
  });

  // Aplicar hooks de criptografia avançada
  encryptionMiddleware.applyHooks(Company, 'Company');

  return Company;
};