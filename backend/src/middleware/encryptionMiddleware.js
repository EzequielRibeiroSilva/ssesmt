const cryptographyService = require('../services/cryptographyService');

/**
 * Middleware de criptografia para modelos Sequelize
 * Implementa criptografia transparente de campos sensíveis
 */
class EncryptionMiddleware {
  constructor() {
    // Configuração de campos sensíveis por modelo
    this.sensitiveFields = {
      User: ['name', 'phone', 'address'],
      Employee: ['name', 'cpf', 'phone', 'address', 'email'],
      Company: ['name', 'cnpj', 'phone', 'address', 'email'],
      Unit: ['name', 'cnpj', 'phone', 'address', 'email'],
      Function: ['name', 'description']
    };

    // Verificar se criptografia está habilitada
    this.encryptionEnabled = process.env.ENCRYPTION_ENABLED === 'true';
    
    if (this.encryptionEnabled) {
      console.log('🔐 EncryptionMiddleware inicializado - Criptografia ATIVA');
    } else {
      console.log('⚠️ EncryptionMiddleware inicializado - Criptografia DESABILITADA');
    }
  }

  /**
   * Hook beforeCreate - Criptografar dados antes de criar
   */
  beforeCreate(modelName) {
    return async (instance, options) => {
      if (!this.encryptionEnabled) {
        return;
      }

      try {
        const fieldsToEncrypt = this.sensitiveFields[modelName] || [];
        let hasEncryptedData = false;

        for (const field of fieldsToEncrypt) {
          const value = instance.getDataValue(field);
          
          if (value && !cryptographyService.isEncrypted(value)) {
            // Criptografar o valor
            const encryptedValue = cryptographyService.encrypt(value);
            
            // Armazenar no campo criptografado
            instance.setDataValue(`${field}_encrypted`, encryptedValue);
            
            // Manter o valor original para compatibilidade (temporário)
            // Em produção, pode ser removido após migração completa
            
            hasEncryptedData = true;
          }
        }

        if (hasEncryptedData) {
          instance.setDataValue('encryption_enabled', true);
          instance.setDataValue('encryption_key_version', cryptographyService.currentKeyVersion);
          instance.setDataValue('last_encryption_update', new Date());
        }

      } catch (error) {
        console.error(`❌ Erro ao criptografar dados no beforeCreate (${modelName}):`, error);
        // Não bloquear a operação em caso de erro de criptografia
      }
    };
  }

  /**
   * Hook beforeUpdate - Criptografar dados antes de atualizar
   */
  beforeUpdate(modelName) {
    return async (instance, options) => {
      if (!this.encryptionEnabled) {
        return;
      }

      try {
        const fieldsToEncrypt = this.sensitiveFields[modelName] || [];
        let hasEncryptedData = false;

        for (const field of fieldsToEncrypt) {
          // Verificar se o campo foi modificado
          if (instance.changed(field)) {
            const value = instance.getDataValue(field);
            
            if (value && !cryptographyService.isEncrypted(value)) {
              // Criptografar o novo valor
              const encryptedValue = cryptographyService.encrypt(value);
              
              // Armazenar no campo criptografado
              instance.setDataValue(`${field}_encrypted`, encryptedValue);
              
              hasEncryptedData = true;
            }
          }
        }

        if (hasEncryptedData) {
          instance.setDataValue('encryption_enabled', true);
          instance.setDataValue('encryption_key_version', cryptographyService.currentKeyVersion);
          instance.setDataValue('last_encryption_update', new Date());
        }

      } catch (error) {
        console.error(`❌ Erro ao criptografar dados no beforeUpdate (${modelName}):`, error);
        // Não bloquear a operação em caso de erro de criptografia
      }
    };
  }

  /**
   * Hook afterFind - Descriptografar dados após buscar
   */
  afterFind(modelName) {
    return async (instances, options) => {
      if (!this.encryptionEnabled || !instances) {
        return;
      }

      try {
        // Normalizar para array
        const instanceArray = Array.isArray(instances) ? instances : [instances];
        
        for (const instance of instanceArray) {
          if (!instance || !instance.dataValues) {
            continue;
          }

          // Verificar se tem dados criptografados
          if (instance.getDataValue('encryption_enabled')) {
            const fieldsToDecrypt = this.sensitiveFields[modelName] || [];
            
            for (const field of fieldsToDecrypt) {
              const encryptedField = `${field}_encrypted`;
              const encryptedValue = instance.getDataValue(encryptedField);
              
              if (encryptedValue && cryptographyService.isEncrypted(encryptedValue)) {
                try {
                  // Descriptografar o valor
                  const decryptedValue = cryptographyService.decrypt(encryptedValue);
                  
                  // Definir o valor descriptografado no campo original
                  instance.setDataValue(field, decryptedValue);
                  
                } catch (decryptError) {
                  console.error(`❌ Erro ao descriptografar campo ${field} (${modelName}):`, decryptError);
                  // Manter valor original em caso de erro
                }
              }
            }
          }
        }

      } catch (error) {
        console.error(`❌ Erro ao descriptografar dados no afterFind (${modelName}):`, error);
        // Não bloquear a operação em caso de erro de descriptografia
      }
    };
  }

  /**
   * Hook afterCreate - Descriptografar dados após criar
   */
  afterCreate(modelName) {
    return this.afterFind(modelName);
  }

  /**
   * Hook afterUpdate - Descriptografar dados após atualizar
   */
  afterUpdate(modelName) {
    return this.afterFind(modelName);
  }

  /**
   * Aplicar hooks em um modelo
   */
  applyHooks(model, modelName) {
    if (!model || !modelName) {
      console.error('❌ Modelo ou nome do modelo não fornecido para aplicar hooks de criptografia');
      return;
    }

    try {
      // Aplicar hooks de criptografia
      model.addHook('beforeCreate', `encrypt_${modelName}_beforeCreate`, this.beforeCreate(modelName));
      model.addHook('beforeUpdate', `encrypt_${modelName}_beforeUpdate`, this.beforeUpdate(modelName));
      model.addHook('afterFind', `decrypt_${modelName}_afterFind`, this.afterFind(modelName));
      model.addHook('afterCreate', `decrypt_${modelName}_afterCreate`, this.afterCreate(modelName));
      model.addHook('afterUpdate', `decrypt_${modelName}_afterUpdate`, this.afterUpdate(modelName));

      console.log(`🔐 Hooks de criptografia aplicados ao modelo ${modelName}`);
      
    } catch (error) {
      console.error(`❌ Erro ao aplicar hooks de criptografia no modelo ${modelName}:`, error);
    }
  }

  /**
   * Migrar dados existentes para formato criptografado
   */
  async migrateExistingData(model, modelName) {
    if (!this.encryptionEnabled) {
      console.log(`⚠️ Criptografia desabilitada - Pulando migração para ${modelName}`);
      return;
    }

    try {
      console.log(`🔄 Iniciando migração de dados existentes para ${modelName}...`);
      
      // Buscar registros não criptografados
      const records = await model.findAll({
        where: {
          encryption_enabled: [null, false]
        }
      });

      console.log(`📊 Encontrados ${records.length} registros para migrar em ${modelName}`);

      let migratedCount = 0;
      const fieldsToEncrypt = this.sensitiveFields[modelName] || [];

      for (const record of records) {
        let hasDataToEncrypt = false;

        // Verificar se há dados sensíveis para criptografar
        for (const field of fieldsToEncrypt) {
          const value = record.getDataValue(field);
          if (value && !cryptographyService.isEncrypted(value)) {
            hasDataToEncrypt = true;
            break;
          }
        }

        if (hasDataToEncrypt) {
          // Atualizar registro (hooks irão criptografar automaticamente)
          await record.save();
          migratedCount++;
        }
      }

      console.log(`✅ Migração concluída para ${modelName}: ${migratedCount} registros migrados`);
      
    } catch (error) {
      console.error(`❌ Erro na migração de dados para ${modelName}:`, error);
    }
  }

  /**
   * Obter estatísticas de criptografia
   */
  async getEncryptionStats(model, modelName) {
    try {
      const total = await model.count();
      const encrypted = await model.count({
        where: {
          encryption_enabled: true
        }
      });

      return {
        modelName,
        total,
        encrypted,
        unencrypted: total - encrypted,
        encryptionRate: total > 0 ? ((encrypted / total) * 100).toFixed(2) + '%' : '0%'
      };
      
    } catch (error) {
      console.error(`❌ Erro ao obter estatísticas de criptografia para ${modelName}:`, error);
      return {
        modelName,
        total: 0,
        encrypted: 0,
        unencrypted: 0,
        encryptionRate: '0%',
        error: error.message
      };
    }
  }
}

// Singleton instance
const encryptionMiddleware = new EncryptionMiddleware();

module.exports = encryptionMiddleware;
