const { DataTypes } = require('sequelize');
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
    }
  }, {
    timestamps: true
  });

  return Company;
};