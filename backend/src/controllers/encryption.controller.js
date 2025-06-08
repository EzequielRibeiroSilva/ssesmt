const cryptographyService = require('../services/cryptographyService');
const encryptionMiddleware = require('../middleware/encryptionMiddleware');
const { User, Employee, Company, Unit } = require('../models');

/**
 * Controller para gerenciar criptografia de dados sensíveis
 */
class EncryptionController {
  
  /**
   * Obter estatísticas de criptografia
   */
  async getStats(req, res) {
    try {
      // Verificar permissões (apenas admin/master)
      if (req.user.type !== 'admin' && req.user.type !== 'master') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas administradores podem acessar estatísticas de criptografia.'
        });
      }

      const models = [
        { model: User, name: 'User' },
        { model: Employee, name: 'Employee' },
        { model: Company, name: 'Company' },
        { model: Unit, name: 'Unit' }
      ];

      const stats = [];
      
      for (const { model, name } of models) {
        const modelStats = await encryptionMiddleware.getEncryptionStats(model, name);
        stats.push(modelStats);
      }

      // Estatísticas do serviço de criptografia
      const serviceStats = cryptographyService.getStats();

      res.json({
        success: true,
        data: {
          service: serviceStats,
          models: stats,
          summary: {
            totalRecords: stats.reduce((sum, stat) => sum + stat.total, 0),
            totalEncrypted: stats.reduce((sum, stat) => sum + stat.encrypted, 0),
            totalUnencrypted: stats.reduce((sum, stat) => sum + stat.unencrypted, 0),
            overallEncryptionRate: stats.length > 0 
              ? ((stats.reduce((sum, stat) => sum + stat.encrypted, 0) / 
                  stats.reduce((sum, stat) => sum + stat.total, 0)) * 100).toFixed(2) + '%'
              : '0%'
          }
        }
      });

    } catch (error) {
      console.error('❌ Erro ao obter estatísticas de criptografia:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Migrar dados existentes para formato criptografado
   */
  async migrateData(req, res) {
    try {
      // Verificar permissões (apenas master)
      if (req.user.type !== 'master') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas usuários master podem executar migração de dados.'
        });
      }

      const { modelName, dryRun = false } = req.body;

      const models = {
        User: { model: User, name: 'User' },
        Employee: { model: Employee, name: 'Employee' },
        Company: { model: Company, name: 'Company' },
        Unit: { model: Unit, name: 'Unit' }
      };

      let modelsToMigrate = [];

      if (modelName && models[modelName]) {
        modelsToMigrate = [models[modelName]];
      } else if (modelName === 'all') {
        modelsToMigrate = Object.values(models);
      } else {
        return res.status(400).json({
          success: false,
          message: 'Modelo inválido. Use: User, Employee, Company, Unit ou "all"'
        });
      }

      const results = [];

      for (const { model, name } of modelsToMigrate) {
        if (dryRun) {
          // Apenas simular migração
          const stats = await encryptionMiddleware.getEncryptionStats(model, name);
          results.push({
            model: name,
            action: 'dry_run',
            recordsToMigrate: stats.unencrypted,
            status: 'simulated'
          });
        } else {
          // Executar migração real
          console.log(`🔄 Iniciando migração para ${name}...`);
          await encryptionMiddleware.migrateExistingData(model, name);
          
          const statsAfter = await encryptionMiddleware.getEncryptionStats(model, name);
          results.push({
            model: name,
            action: 'migrate',
            recordsMigrated: statsAfter.encrypted,
            status: 'completed'
          });
        }
      }

      res.json({
        success: true,
        message: dryRun ? 'Simulação de migração concluída' : 'Migração concluída com sucesso',
        data: {
          dryRun,
          results,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Erro na migração de dados:', error);
      res.status(500).json({
        success: false,
        message: 'Erro na migração de dados',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Rotacionar chaves de criptografia
   */
  async rotateKeys(req, res) {
    try {
      // Verificar permissões (apenas master)
      if (req.user.type !== 'master') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas usuários master podem rotacionar chaves.'
        });
      }

      const oldVersion = cryptographyService.currentKeyVersion;
      const newVersion = cryptographyService.rotateKeys();

      res.json({
        success: true,
        message: 'Chaves rotacionadas com sucesso',
        data: {
          oldVersion,
          newVersion,
          timestamp: new Date().toISOString(),
          note: 'Dados existentes continuam acessíveis com chaves antigas'
        }
      });

    } catch (error) {
      console.error('❌ Erro ao rotacionar chaves:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao rotacionar chaves',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Validar integridade dos dados criptografados
   */
  async validateIntegrity(req, res) {
    try {
      // Verificar permissões (apenas admin/master)
      if (req.user.type !== 'admin' && req.user.type !== 'master') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas administradores podem validar integridade.'
        });
      }

      const { modelName, limit = 10 } = req.query;

      const models = {
        User: { model: User, name: 'User' },
        Employee: { model: Employee, name: 'Employee' },
        Company: { model: Company, name: 'Company' },
        Unit: { model: Unit, name: 'Unit' }
      };

      if (!models[modelName]) {
        return res.status(400).json({
          success: false,
          message: 'Modelo inválido. Use: User, Employee, Company ou Unit'
        });
      }

      const { model, name } = models[modelName];
      
      // Buscar registros criptografados
      const records = await model.findAll({
        where: {
          encryption_enabled: true
        },
        limit: parseInt(limit)
      });

      const results = [];
      const sensitiveFields = encryptionMiddleware.sensitiveFields[name] || [];

      for (const record of records) {
        const recordResult = {
          id: record.id,
          fields: {}
        };

        for (const field of sensitiveFields) {
          const encryptedField = `${field}_encrypted`;
          const encryptedValue = record.getDataValue(encryptedField);
          
          if (encryptedValue) {
            const validation = cryptographyService.validateIntegrity(encryptedValue);
            recordResult.fields[field] = validation;
          }
        }

        results.push(recordResult);
      }

      const validCount = results.reduce((count, record) => {
        const validFields = Object.values(record.fields).filter(field => field.valid).length;
        return count + (validFields > 0 ? 1 : 0);
      }, 0);

      res.json({
        success: true,
        data: {
          model: name,
          totalRecords: results.length,
          validRecords: validCount,
          invalidRecords: results.length - validCount,
          integrityRate: results.length > 0 ? ((validCount / results.length) * 100).toFixed(2) + '%' : '0%',
          details: results
        }
      });

    } catch (error) {
      console.error('❌ Erro ao validar integridade:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao validar integridade',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Configurar criptografia (habilitar/desabilitar)
   */
  async configure(req, res) {
    try {
      // Verificar permissões (apenas master)
      if (req.user.type !== 'master') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas usuários master podem configurar criptografia.'
        });
      }

      const { enabled } = req.body;

      if (typeof enabled !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'Parâmetro "enabled" deve ser boolean'
        });
      }

      // Atualizar configuração (em produção, salvar no banco ou arquivo de config)
      process.env.ENCRYPTION_ENABLED = enabled.toString();
      encryptionMiddleware.encryptionEnabled = enabled;

      res.json({
        success: true,
        message: `Criptografia ${enabled ? 'habilitada' : 'desabilitada'} com sucesso`,
        data: {
          enabled,
          timestamp: new Date().toISOString(),
          note: enabled 
            ? 'Novos dados serão criptografados automaticamente'
            : 'Dados existentes permanecem criptografados, mas novos dados não serão criptografados'
        }
      });

    } catch (error) {
      console.error('❌ Erro ao configurar criptografia:', error);
      res.status(500).json({
        success: false,
        message: 'Erro ao configurar criptografia',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new EncryptionController();
