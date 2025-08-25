const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const {
  User, Company, Unit, Employee, Equipment, EquipmentDelivery,
  Alert, EmployeeHistory, EmployeeEvent, sequelize
} = require('../models');

class RecoveryService {
  constructor() {
    this.backupDir = path.join(__dirname, '../../backups');
  }

  // Listar backups disponíveis com paginação
  async listAvailableBackups(page = 1, limit = 10) {
    try {
      const manifestFiles = fs.readdirSync(this.backupDir)
        .filter(file => file.endsWith('-manifest.json'))
        .map(file => {
          const manifestPath = path.join(this.backupDir, file);
          const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
          const stats = fs.statSync(manifestPath);

          return {
            ...manifest,
            manifestFile: file,
            createdAt: stats.birthtime,
            size: this.formatBytes(manifest.totalSize || 0),
            status: 'success' // Assumir sucesso se o manifesto existe
          };
        })
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      // Aplicar paginação
      const total = manifestFiles.length;
      const offset = (page - 1) * limit;
      const paginatedFiles = manifestFiles.slice(offset, offset + limit);

      return {
        backups: paginatedFiles,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('❌ Erro ao listar backups:', error);
      throw error;
    }
  }

  // Verificar integridade de um backup
  async verifyBackupIntegrity(backupId) {
    try {
      console.log(`🔍 Verificando integridade do backup: ${backupId}`);
      
      const manifestFile = path.join(this.backupDir, `${backupId}-manifest.json`);
      if (!fs.existsSync(manifestFile)) {
        throw new Error(`Manifesto não encontrado: ${manifestFile}`);
      }

      const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
      const issues = [];

      // Verificar arquivos SQL
      if (manifest.backups.sqlBackup) {
        if (!fs.existsSync(manifest.backups.sqlBackup.file)) {
          issues.push(`Arquivo SQL não encontrado: ${manifest.backups.sqlBackup.file}`);
        }
      }

      // Verificar arquivos JSON
      if (manifest.backups.jsonBackup) {
        if (!fs.existsSync(manifest.backups.jsonBackup.file)) {
          issues.push(`Arquivo JSON não encontrado: ${manifest.backups.jsonBackup.file}`);
        } else {
          // Verificar se o JSON é válido
          try {
            const jsonData = JSON.parse(fs.readFileSync(manifest.backups.jsonBackup.file, 'utf8'));
            if (!jsonData.metadata || !jsonData.data) {
              issues.push('Estrutura do backup JSON inválida');
            }
          } catch (error) {
            issues.push(`JSON corrompido: ${error.message}`);
          }
        }
      }

      // Verificar arquivos de upload
      if (manifest.backups.filesBackup && manifest.backups.filesBackup.file) {
        if (!fs.existsSync(manifest.backups.filesBackup.file)) {
          issues.push(`Diretório de arquivos não encontrado: ${manifest.backups.filesBackup.file}`);
        }
      }

      const isValid = issues.length === 0;
      
      console.log(isValid ? '✅ Backup íntegro' : '❌ Problemas encontrados no backup');
      if (!isValid) {
        console.log('🔍 Problemas:', issues);
      }

      return {
        isValid,
        issues,
        manifest
      };
    } catch (error) {
      console.error('❌ Erro ao verificar integridade:', error);
      throw error;
    }
  }

  // Recuperação completa do sistema
  async performFullRecovery(backupId, options = {}) {
    try {
      console.log(`🔄 Iniciando recuperação completa do backup: ${backupId}`);
      
      // 1. Verificar integridade
      const verification = await this.verifyBackupIntegrity(backupId);
      if (!verification.isValid) {
        throw new Error(`Backup corrompido: ${verification.issues.join(', ')}`);
      }

      const manifest = verification.manifest;
      
      // 2. Criar backup de segurança antes da recuperação
      if (!options.skipSafetyBackup) {
        console.log('🛡️ Criando backup de segurança antes da recuperação...');
        const backupService = require('./backup.service');
        await backupService.createFullBackup('pre-recovery-safety');
      }

      // 3. Recuperar banco de dados
      if (manifest.backups.sqlBackup && !options.skipDatabase) {
        await this.recoverDatabase(manifest.backups.sqlBackup);
      }

      // 4. Recuperar arquivos
      if (manifest.backups.filesBackup && !options.skipFiles) {
        await this.recoverFiles(manifest.backups.filesBackup);
      }

      // 5. Verificar dados após recuperação
      await this.verifyRecoveredData(manifest.backups.jsonBackup);

      console.log('✅ Recuperação completa realizada com sucesso!');
      
      return {
        success: true,
        backupId,
        recoveredAt: new Date().toISOString(),
        manifest
      };
    } catch (error) {
      console.error('❌ Erro na recuperação completa:', error);
      throw error;
    }
  }

  // Recuperar banco de dados
  async recoverDatabase(sqlBackup) {
    try {
      console.log('🗄️ Recuperando banco de dados...');
      
      const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME,
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      };

      // Comando para restaurar o banco - usando comando global do PATH
      const restoreCommand = `PGPASSWORD="${dbConfig.password}" psql -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.username} -d ${dbConfig.database} -f "${sqlBackup.file}"`;
      
      await execAsync(restoreCommand);
      
      console.log('✅ Banco de dados recuperado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao recuperar banco de dados:', error);
      throw error;
    }
  }

  // Recuperar arquivos
  async recoverFiles(filesBackup) {
    try {
      console.log('📎 Recuperando arquivos...');
      
      const uploadsDir = path.join(__dirname, '../../uploads');
      
      // Criar backup dos arquivos atuais
      const currentBackupDir = path.join(__dirname, '../../uploads-backup-' + Date.now());
      if (fs.existsSync(uploadsDir)) {
        await execAsync(`cp -r "${uploadsDir}" "${currentBackupDir}"`);
        console.log(`📁 Backup dos arquivos atuais criado em: ${currentBackupDir}`);
      }

      // Limpar diretório atual
      if (fs.existsSync(uploadsDir)) {
        await execAsync(`rm -rf "${uploadsDir}"`);
      }

      // Restaurar arquivos do backup
      fs.mkdirSync(uploadsDir, { recursive: true });
      if (fs.existsSync(filesBackup.file)) {
        await execAsync(`cp -r "${filesBackup.file}"/* "${uploadsDir}/"`);
      }
      
      console.log('✅ Arquivos recuperados com sucesso');
    } catch (error) {
      console.error('❌ Erro ao recuperar arquivos:', error);
      throw error;
    }
  }

  // Verificar dados após recuperação
  async verifyRecoveredData(jsonBackup) {
    try {
      console.log('🔍 Verificando dados recuperados...');
      
      if (!jsonBackup || !fs.existsSync(jsonBackup.file)) {
        console.log('⚠️ Backup JSON não disponível para verificação');
        return;
      }

      const backupData = JSON.parse(fs.readFileSync(jsonBackup.file, 'utf8'));
      const expectedCounts = backupData.counts;

      // Contar registros atuais no banco
      const [users, companies, units, employees, equipment, deliveries, alerts, history, events] = await Promise.all([
        User.count(),
        Company.count(),
        Unit.count(),
        Employee.count(),
        Equipment.count(),
        EquipmentDelivery.count(),
        Alert.count(),
        EmployeeHistory.count(),
        EmployeeEvent.count()
      ]);

      const actualCounts = {
        users, companies, units, employees, equipment,
        deliveries, alerts, history, events
      };

      // Comparar contagens
      const discrepancies = [];
      for (const [table, expectedCount] of Object.entries(expectedCounts)) {
        const actualCount = actualCounts[table];
        if (actualCount !== expectedCount) {
          discrepancies.push(`${table}: esperado ${expectedCount}, encontrado ${actualCount}`);
        }
      }

      if (discrepancies.length > 0) {
        console.log('⚠️ Discrepâncias encontradas:', discrepancies);
      } else {
        console.log('✅ Dados verificados - contagens corretas');
      }

      console.log('📊 Contagens atuais:', actualCounts);
      
      return {
        expectedCounts,
        actualCounts,
        discrepancies,
        isValid: discrepancies.length === 0
      };
    } catch (error) {
      console.error('❌ Erro ao verificar dados recuperados:', error);
      throw error;
    }
  }

  // Recuperação seletiva (apenas tabelas específicas)
  async performSelectiveRecovery(backupId, tables = []) {
    try {
      console.log(`🎯 Iniciando recuperação seletiva: ${tables.join(', ')}`);
      
      const verification = await this.verifyBackupIntegrity(backupId);
      if (!verification.isValid) {
        throw new Error(`Backup corrompido: ${verification.issues.join(', ')}`);
      }

      const manifest = verification.manifest;
      
      if (!manifest.backups.jsonBackup) {
        throw new Error('Backup JSON não disponível para recuperação seletiva');
      }

      const backupData = JSON.parse(fs.readFileSync(manifest.backups.jsonBackup.file, 'utf8'));
      
      // Recuperar tabelas específicas
      for (const table of tables) {
        if (backupData.data[table]) {
          await this.recoverTable(table, backupData.data[table]);
        } else {
          console.log(`⚠️ Tabela ${table} não encontrada no backup`);
        }
      }

      console.log('✅ Recuperação seletiva concluída');
      
      return {
        success: true,
        recoveredTables: tables,
        backupId
      };
    } catch (error) {
      console.error('❌ Erro na recuperação seletiva:', error);
      throw error;
    }
  }

  // Recuperar uma tabela específica
  async recoverTable(tableName, data) {
    try {
      console.log(`📋 Recuperando tabela: ${tableName} (${data.length} registros)`);
      
      const models = {
        users: User,
        companies: Company,
        units: Unit,
        employees: Employee,
        equipment: Equipment,
        deliveries: EquipmentDelivery,
        alerts: Alert,
        history: EmployeeHistory,
        events: EmployeeEvent
      };

      const model = models[tableName];
      if (!model) {
        throw new Error(`Modelo não encontrado para tabela: ${tableName}`);
      }

      // Usar transação para garantir consistência
      await sequelize.transaction(async (t) => {
        // Limpar tabela atual
        await model.destroy({ where: {}, transaction: t });
        
        // Inserir dados do backup
        for (const record of data) {
          // Remover campos de timestamp se existirem para evitar conflitos
          const { createdAt, updatedAt, ...recordData } = record;
          await model.create(recordData, { transaction: t });
        }
      });

      console.log(`✅ Tabela ${tableName} recuperada com sucesso`);
    } catch (error) {
      console.error(`❌ Erro ao recuperar tabela ${tableName}:`, error);
      throw error;
    }
  }

  // Utilitários
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

module.exports = new RecoveryService();
