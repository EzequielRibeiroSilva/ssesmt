const { DataTypes } = require('sequelize');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');
const EncryptionService = require('../services/encryptionService');

module.exports = (sequelize) => {
  const Employee = sequelize.define('Employee', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.TEXT, // Mudado para TEXT para armazenar dados criptografados
      allowNull: false,
      comment: 'Nome do colaborador (criptografado)',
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
    matricula: {
      type: DataTypes.STRING,
      allowNull: false
    },
    setor: {
      type: DataTypes.STRING,
      allowNull: false
    },
    funcao: {
      type: DataTypes.STRING,
      allowNull: false
    },
    admissao: {
      type: DataTypes.DATE,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('ativo', 'afastado', 'desligado'),
      allowNull: false,
      defaultValue: 'ativo'
    },
    // NOVO CAMPO PARA SISTEMA MULTI-UNIDADES
    UnitId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional para manter compatibilidade durante migração
      comment: 'ID da unidade à qual o colaborador pertence'
    },
    // NOVO CAMPO PARA SISTEMA DE FUNÇÕES
    functionId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional - colaborador pode não ter função específica
      comment: 'ID da função estruturada do colaborador'
    },
    // NOVO CAMPO PARA IDENTIFICAR PCD
    isPcd: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se o colaborador é Pessoa com Deficiência (PCD)'
    },

    // CAMPOS DE CRIPTOGRAFIA AVANÇADA
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome criptografado com novo sistema'
    },
    cpf_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'CPF criptografado com novo sistema'
    },
    // Campo virtual para CPF (compatibilidade com middleware de criptografia)
    cpf: {
      type: DataTypes.VIRTUAL,
      get() {
        // Tentar obter CPF descriptografado ou usar matrícula como fallback
        try {
          const encryptedCpf = this.getDataValue('cpf_encrypted');
          if (encryptedCpf) {
            return EncryptionService.decryptField(encryptedCpf);
          }
          return this.getDataValue('matricula') || '';
        } catch (error) {
          console.warn('⚠️ Erro ao descriptografar CPF, usando matrícula:', error.message);
          return this.getDataValue('matricula') || '';
        }
      },
      set(value) {
        if (value) {
          this.setDataValue('cpf_encrypted', EncryptionService.encryptField(value));
        }
      }
    },
    // Campo virtual para Email (compatibilidade com middleware de criptografia)
    email: {
      type: DataTypes.VIRTUAL,
      get() {
        try {
          const encryptedEmail = this.getDataValue('email_encrypted');
          if (encryptedEmail) {
            return EncryptionService.decryptField(encryptedEmail);
          }
          return null;
        } catch (error) {
          console.warn('⚠️ Erro ao descriptografar email:', error.message);
          return null;
        }
      },
      set(value) {
        if (value) {
          this.setDataValue('email_encrypted', EncryptionService.encryptField(value));
        }
      }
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
  encryptionMiddleware.applyHooks(Employee, 'Employee');

  return Employee;
};