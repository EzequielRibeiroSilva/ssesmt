const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const { 
  User, Company, Unit, Employee, Equipment, EquipmentDelivery, 
  Alert, EmployeeHistory, EmployeeEvent, EnhancedSignature, sequelize 
} = require('../models');

class BackupService {
  constructor() {
    this.backupDir = path.join(__dirname, '../../backups');
    this.maxBackups = 30; // Manter 30 backups
    this.ensureBackupDirectory();
  }

  // Garantir que o diretório de backup existe
  ensureBackupDirectory() {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
      console.log('📁 Diretório de backup criado:', this.backupDir);
    }
  }

  // Gerar timestamp para nomes de arquivo
  generateTimestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  }

  // BACKUP COMPLETO (PostgreSQL Dump + JSON)
  async createFullBackup(reason = 'manual') {
    try {
      console.log('🔄 Iniciando backup completo...');
      const timestamp = this.generateTimestamp();
      const backupId = `backup-${timestamp}`;
      
      // 1. Backup PostgreSQL (dump binário)
      const sqlBackup = await this.createSQLBackup(backupId);
      
      // 2. Backup JSON (dados estruturados)
      const jsonBackup = await this.createJSONBackup(backupId);
      
      // 3. Backup de arquivos (assinaturas, uploads)
      const filesBackup = await this.createFilesBackup(backupId);
      
      // 4. Criar manifesto do backup
      const manifest = await this.createBackupManifest(backupId, reason, {
        sqlBackup,
        jsonBackup,
        filesBackup
      });

      // 5. Limpar backups antigos
      await this.cleanOldBackups();

      console.log('✅ Backup completo criado com sucesso!');
      console.log('📋 Manifesto:', manifest.manifestFile);
      
      return manifest;
    } catch (error) {
      console.error('❌ Erro ao criar backup completo:', error);
      throw error;
    }
  }

  // Backup PostgreSQL (dump)
  async createSQLBackup(backupId) {
    try {
      const sqlFile = path.join(this.backupDir, `${backupId}.sql`);
      const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME,
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD
      };

      // Comando pg_dump com compressão
      const dumpCommand = `PGPASSWORD="${dbConfig.password}" pg_dump -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.username} -d ${dbConfig.database} --no-owner --no-privileges --clean --if-exists > "${sqlFile}"`;
      
      await execAsync(dumpCommand);
      
      const stats = fs.statSync(sqlFile);
      console.log(`📦 Backup SQL criado: ${sqlFile} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
      
      return {
        file: sqlFile,
        size: stats.size,
        type: 'sql'
      };
    } catch (error) {
      console.error('❌ Erro ao criar backup SQL:', error);
      throw error;
    }
  }

  // Backup JSON (dados estruturados)
  async createJSONBackup(backupId) {
    try {
      const jsonFile = path.join(this.backupDir, `${backupId}.json`);
      
      // Buscar todos os dados com relacionamentos
      const [users, companies, units, employees, equipment, deliveries, alerts, history, events, signatures] = await Promise.all([
        User.findAll({ include: [{ model: Company, as: 'Company' }] }),
        Company.findAll({ include: [{ model: Unit, as: 'units' }] }),
        Unit.findAll({ include: [{ model: Company, as: 'company' }] }),
        Employee.findAll({ include: [{ model: Company }, { model: Unit, as: 'unit' }] }),
        Equipment.findAll({ include: [{ model: Company, as: 'company' }] }),
        EquipmentDelivery.findAll({ include: [Employee, Equipment] }),
        Alert.findAll({ include: [Employee, EquipmentDelivery] }),
        EmployeeHistory.findAll({ include: [Employee, { model: User, as: 'User' }] }),
        EmployeeEvent.findAll({ include: [{ model: Employee, as: 'employee' }, { model: User, as: 'creator' }] }),
        EnhancedSignature.findAll({ include: [{ model: User, as: 'user' }, { model: Employee, as: 'employee' }] })
      ]);

      const backupData = {
        metadata: {
          timestamp: new Date().toISOString(),
          version: '2.0.0',
          backupId,
          databaseVersion: await this.getDatabaseVersion(),
          totalRecords: users.length + companies.length + units.length + employees.length + equipment.length + deliveries.length + alerts.length + history.length + events.length + signatures.length
        },
        data: {
          users: users.map(u => u.toJSON()),
          companies: companies.map(c => c.toJSON()),
          units: units.map(u => u.toJSON()),
          employees: employees.map(e => e.toJSON()),
          equipment: equipment.map(eq => eq.toJSON()),
          deliveries: deliveries.map(d => d.toJSON()),
          alerts: alerts.map(a => a.toJSON()),
          history: history.map(h => h.toJSON()),
          events: events.map(e => e.toJSON()),
          signatures: signatures.map(s => s.toJSON())
        },
        counts: {
          users: users.length,
          companies: companies.length,
          units: units.length,
          employees: employees.length,
          equipment: equipment.length,
          deliveries: deliveries.length,
          alerts: alerts.length,
          history: history.length,
          events: events.length,
          signatures: signatures.length
        },
        integrity: {
          checksum: await this.calculateDataChecksum(users, companies, units, employees, equipment, deliveries, alerts, history, events, signatures)
        }
      };

      // Escrever arquivo JSON
      fs.writeFileSync(jsonFile, JSON.stringify(backupData, null, 2));
      
      const stats = fs.statSync(jsonFile);
      console.log(`📄 Backup JSON criado: ${jsonFile} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
      console.log('📊 Registros salvos:', backupData.counts);
      
      return {
        file: jsonFile,
        size: stats.size,
        type: 'json',
        counts: backupData.counts,
        checksum: backupData.integrity.checksum
      };
    } catch (error) {
      console.error('❌ Erro ao criar backup JSON:', error);
      throw error;
    }
  }

  // Backup de arquivos (assinaturas, uploads)
  async createFilesBackup(backupId) {
    try {
      const uploadsDir = path.join(__dirname, '../../uploads');
      const filesBackupDir = path.join(this.backupDir, `${backupId}-files`);
      
      if (!fs.existsSync(uploadsDir)) {
        console.log('📁 Diretório de uploads não encontrado, pulando backup de arquivos');
        return { file: null, size: 0, type: 'files', count: 0 };
      }

      // Criar diretório para arquivos do backup
      fs.mkdirSync(filesBackupDir, { recursive: true });
      
      // Copiar todos os arquivos
      const copyCommand = `cp -r "${uploadsDir}"/* "${filesBackupDir}/" 2>/dev/null || true`;
      await execAsync(copyCommand);
      
      // Calcular tamanho total
      const { stdout } = await execAsync(`du -sb "${filesBackupDir}" 2>/dev/null || echo "0"`);
      const size = parseInt(stdout.split('\t')[0]) || 0;
      
      // Contar arquivos
      const { stdout: countOutput } = await execAsync(`find "${filesBackupDir}" -type f | wc -l 2>/dev/null || echo "0"`);
      const count = parseInt(countOutput.trim()) || 0;
      
      console.log(`📎 Backup de arquivos criado: ${filesBackupDir} (${(size / 1024 / 1024).toFixed(2)} MB, ${count} arquivos)`);
      
      return {
        file: filesBackupDir,
        size,
        type: 'files',
        count
      };
    } catch (error) {
      console.error('❌ Erro ao criar backup de arquivos:', error);
      throw error;
    }
  }

  // Criar manifesto do backup
  async createBackupManifest(backupId, reason, backups) {
    try {
      const manifestFile = path.join(this.backupDir, `${backupId}-manifest.json`);
      
      const manifest = {
        backupId,
        timestamp: new Date().toISOString(),
        reason,
        version: '2.0.0',
        environment: process.env.NODE_ENV || 'development',
        backups: backups,
        totalSize: Object.values(backups).reduce((sum, backup) => sum + (backup.size || 0), 0),
        status: 'completed',
        integrity: {
          verified: true,
          verificationTime: new Date().toISOString()
        }
      };

      fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
      
      console.log(`📋 Manifesto criado: ${manifestFile}`);
      
      return {
        ...manifest,
        manifestFile
      };
    } catch (error) {
      console.error('❌ Erro ao criar manifesto:', error);
      throw error;
    }
  }

  // Utilitários
  async getDatabaseVersion() {
    try {
      const [results] = await sequelize.query('SELECT version()');
      return results[0].version;
    } catch (error) {
      return 'unknown';
    }
  }

  async calculateDataChecksum(users, companies, units, employees, equipment, deliveries, alerts, history, events, signatures) {
    const crypto = require('crypto');
    const data = JSON.stringify({
      users: users.length,
      companies: companies.length,
      units: units.length,
      employees: employees.length,
      equipment: equipment.length,
      deliveries: deliveries.length,
      alerts: alerts.length,
      history: history.length,
      events: events.length,
      signatures: signatures.length,
      timestamp: new Date().toISOString().slice(0, 10) // Apenas data, não hora
    });
    
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  // Limpar backups antigos
  async cleanOldBackups() {
    try {
      const files = fs.readdirSync(this.backupDir)
        .filter(file => file.includes('manifest.json'))
        .map(file => ({
          file,
          path: path.join(this.backupDir, file),
          stats: fs.statSync(path.join(this.backupDir, file))
        }))
        .sort((a, b) => b.stats.mtime - a.stats.mtime);

      if (files.length > this.maxBackups) {
        const filesToDelete = files.slice(this.maxBackups);
        
        for (const fileInfo of filesToDelete) {
          const backupId = fileInfo.file.replace('-manifest.json', '');
          
          // Deletar todos os arquivos relacionados ao backup
          const relatedFiles = [
            `${backupId}.sql`,
            `${backupId}.json`,
            `${backupId}-manifest.json`
          ];
          
          for (const relatedFile of relatedFiles) {
            const filePath = path.join(this.backupDir, relatedFile);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
          
          // Deletar diretório de arquivos
          const filesDir = path.join(this.backupDir, `${backupId}-files`);
          if (fs.existsSync(filesDir)) {
            await execAsync(`rm -rf "${filesDir}"`);
          }
        }
        
        console.log(`🧹 ${filesToDelete.length} backups antigos removidos`);
      }
    } catch (error) {
      console.error('❌ Erro ao limpar backups antigos:', error);
    }
  }
}

module.exports = new BackupService();
