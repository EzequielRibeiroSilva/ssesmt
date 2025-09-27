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
  const Employee = sequelize.define('Employee', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nome do colaborador'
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
      type: DataTypes.DATEONLY,
      allowNull: false,
      set(value) {
        this.setDataValue('admissao', value);
      },
      get() {
        const value = this.getDataValue('admissao');

        // CORREÇÃO CRÍTICA: Para DATEONLY, retornar apenas a data ISO sem conversão de timezone
        if (value instanceof Date) {
          // Para DATEONLY, extrair apenas a parte da data (YYYY-MM-DD)
          const year = value.getUTCFullYear();
          const month = String(value.getUTCMonth() + 1).padStart(2, '0');
          const day = String(value.getUTCDate()).padStart(2, '0');
          const isoDateString = `${year}-${month}-${day}`;

          return isoDateString;
        }

        return value;
      }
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
    // NOVO CAMPO PARA SISTEMA DE SETORES
    sectorId: {
      type: DataTypes.UUID,
      allowNull: true, // Opcional - colaborador pode não ter setor específico
      comment: 'ID do setor estruturado do colaborador'
    },
    // NOVO CAMPO PARA IDENTIFICAR PCD
    isPcd: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Indica se o colaborador é Pessoa com Deficiência (PCD)'
    },
    // Campos adicionais para dados pessoais
    cpf: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'CPF do colaborador'
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Número de WhatsApp do colaborador (obrigatório para confirmações)'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço do colaborador'
    },
    // ========================================
    // CAMPOS CRIPTOGRAFADOS (SHADOW MODE) - FASE 4
    // ========================================
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Nome do colaborador criptografado (Shadow Mode)'
    },
    name_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por nome'
    },
    cpf_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'CPF do colaborador criptografado (Shadow Mode)'
    },
    cpf_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Hash SHA-256 para busca por CPF'
    },
    phone_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Telefone do colaborador criptografado (Shadow Mode)'
    },
    address_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Endereço do colaborador criptografado (Shadow Mode)'
    },
    // ========================================
    // CONFIRMAÇÃO DIGITAL DA FICHA DE EPI
    // ========================================
    fichaConfirmationCode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Código de confirmação digital da ficha de EPI (ex: CONF-FICHA-20250701-XXXX)'
    }
  }, {
    timestamps: true,
    hooks: {
      // ========================================
      // HOOKS DE CRIPTOGRAFIA (SHADOW MODE)
      // ========================================
      beforeCreate: async (employee, options) => {
        await encryptSensitiveFields(employee, options);
      },

      beforeUpdate: async (employee, options) => {
        await encryptSensitiveFields(employee, options);
      },

      beforeBulkCreate: async (employees, options) => {
        for (const employee of employees) {
          await encryptSensitiveFields(employee, options);
        }
      },

      beforeBulkUpdate: async (options) => {
        if (options.attributes) {
          await encryptSensitiveFields(options.attributes, options);
        }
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
  async function encryptSensitiveFields(employee) {
    // Só criptografar se o serviço estiver disponível e habilitado
    if (!encryptionService || process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
      return;
    }

    try {
      // Criptografar nome se foi alterado ou é novo registro
      if (employee.name && (!employee.changed || employee.changed('name'))) {
        // Log removido por segurança
        employee.name_encrypted = encryptionService.encryptField(employee.name);
        employee.name_search_hash = encryptionService.generateSearchHash(employee.name);
      }

      // Criptografar CPF se foi alterado ou é novo registro
      if (employee.cpf && (!employee.changed || employee.changed('cpf'))) {
        // Log removido por segurança
        employee.cpf_encrypted = encryptionService.encryptField(employee.cpf);
        employee.cpf_search_hash = encryptionService.generateSearchHash(employee.cpf);
      }

      // Criptografar telefone se foi alterado ou é novo registro
      if (employee.phone && (!employee.changed || employee.changed('phone'))) {
        // Log removido por segurança
        employee.phone_encrypted = encryptionService.encryptField(employee.phone);
      }

      // Criptografar endereço se foi alterado ou é novo registro
      if (employee.address && (!employee.changed || employee.changed('address'))) {
        // Log removido por segurança
        employee.address_encrypted = encryptionService.encryptField(employee.address);
      }

    } catch (error) {
      console.error("Erro de segurança - detalhes removidos");
      // Em Shadow Mode, não falhar se a criptografia der erro
      // Apenas logar o erro e continuar
    }
  }

  // Associações são definidas no index.js para evitar duplicação

  return Employee;
};