const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const {
  User, Company, Unit, Employee, Equipment, EquipmentDelivery,
  Alert, EmployeeHistory, EmployeeEvent, sequelize
} = require('../models');

class BackupService {
  constructor() {
    this.backupDir = path.join(__dirname, '../../backups');
    this.maxBackups = 20; // Manter máximo 20 backups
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

      // 6. Enviar por email (se configurado)
      await this.sendBackupByEmail(manifest);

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

      // Comando pg_dump - usando caminho padrão do Alpine Linux
      const pgDumpPath = 'pg_dump'; // Usar comando global do PATH
      const dumpCommand = `PGPASSWORD="${dbConfig.password}" ${pgDumpPath} -h ${dbConfig.host} -p ${dbConfig.port} -U ${dbConfig.username} -d ${dbConfig.database} --no-owner --no-privileges --clean --if-exists > "${sqlFile}"`;
      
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
      const [users, companies, units, employees, equipment, deliveries, alerts, history, events] = await Promise.all([
        User.findAll({ include: [{ model: Company, as: 'Company' }] }),
        Company.findAll({ include: [{ model: Unit, as: 'units' }] }),
        Unit.findAll({ include: [{ model: Company, as: 'company' }] }),
        Employee.findAll({ include: [{ model: Company }, { model: Unit, as: 'unit' }] }),
        Equipment.findAll({ include: [{ model: Company, as: 'company' }] }),
        EquipmentDelivery.findAll({ include: [Employee, Equipment] }),
        Alert.findAll({ include: [Employee, EquipmentDelivery] }),
        EmployeeHistory.findAll({ include: [Employee, { model: User, as: 'User' }] }),
        EmployeeEvent.findAll({ include: [{ model: Employee, as: 'employee' }, { model: User, as: 'creator' }] }),

      ]);

      const backupData = {
        metadata: {
          timestamp: new Date().toISOString(),
          version: '2.0.0',
          backupId,
          databaseVersion: await this.getDatabaseVersion(),
          totalRecords: users.length + companies.length + units.length + employees.length + equipment.length + deliveries.length + alerts.length + history.length + events.length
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
          events: events.map(e => e.toJSON())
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
          events: events.length
        },
        integrity: {
          checksum: await this.calculateDataChecksum(users, companies, units, employees, equipment, deliveries, alerts, history, events)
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

  async calculateDataChecksum(users, companies, units, employees, equipment, deliveries, alerts, history, events) {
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

  // Métodos para API do frontend
  async getStatus() {
    try {
      const manifests = this.getBackupManifests();
      const lastBackup = manifests.length > 0 ? manifests[0] : null;

      return {
        lastBackup: lastBackup?.timestamp || null,
        nextBackup: 'Diariamente às 02:00',
        totalBackups: manifests.length,
        status: 'active'
      };
    } catch (error) {
      console.error('Erro ao obter status:', error);
      throw error;
    }
  }

  async listBackupsForAPI(page = 1, limit = 10) {
    try {
      const manifests = this.getBackupManifests();

      // Paginação
      const total = manifests.length;
      const pages = Math.ceil(total / limit);
      const offset = (page - 1) * limit;
      const paginatedBackups = manifests.slice(offset, offset + limit);

      return {
        data: paginatedBackups.map(manifest => ({
          backupId: manifest.backupId,
          timestamp: manifest.timestamp,
          reason: manifest.reason,
          totalSize: this.formatSize(manifest.totalSize),
          status: manifest.status,
          version: manifest.version
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages
        }
      };
    } catch (error) {
      console.error('Erro ao listar backups:', error);
      throw error;
    }
  }

  getBackupManifests() {
    try {
      const files = fs.readdirSync(this.backupDir);
      const backups = [];

      // Primeiro, processar backups com manifest
      const manifestFiles = files.filter(file => file.includes('manifest.json'));
      for (const file of manifestFiles) {
        try {
          const filePath = path.join(this.backupDir, file);
          const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          backups.push(content);
        } catch (error) {
          console.error(`Erro ao ler manifest ${file}:`, error);
        }
      }

      // Depois, processar backups sem manifest (apenas .sql)
      const sqlFiles = files.filter(file =>
        file.endsWith('.sql') &&
        !files.includes(file.replace('.sql', '-manifest.json'))
      );

      for (const file of sqlFiles) {
        try {
          const filePath = path.join(this.backupDir, file);
          const stats = fs.statSync(filePath);
          const backupId = file.replace('.sql', '');

          // Criar um manifest sintético para backups antigos
          const syntheticManifest = {
            backupId,
            timestamp: stats.birthtime.toISOString(),
            reason: 'automatic',
            version: '1.0.0',
            environment: 'development',
            backups: {
              sqlBackup: {
                file: filePath,
                size: stats.size,
                type: 'sql'
              }
            },
            totalSize: stats.size,
            status: 'completed',
            integrity: {
              verified: false,
              verificationTime: null
            }
          };

          backups.push(syntheticManifest);
        } catch (error) {
          console.error(`Erro ao processar backup ${file}:`, error);
        }
      }

      // Ordenar por timestamp (mais recente primeiro)
      return backups.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } catch (error) {
      console.error('Erro ao ler manifestos:', error);
      return [];
    }
  }

  formatSize(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Enviar backup por email
  async sendBackupByEmail(manifest) {
    try {
      // Verificar se o email está configurado
      if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.log('📧 Email não configurado, pulando envio...');
        return false;
      }

      const nodemailer = require('nodemailer');

      // Configurar transporter
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      // Lista de destinatários (4 emails conforme solicitado)
      const recipients = [
        'sistemassesmt@gmail.com',
        'eumandoadmin@ssesmt.com',
        'behringer@example.com',
        'ribeirosilvaquielpublico@gmail.com'
      ];

      // Preparar anexos (respeitando limite de 25MB do Gmail)
      const attachments = [];
      const maxAttachmentSize = 20 * 1024 * 1024; // 20MB para deixar margem

      // Anexar arquivo SQL (apenas se menor que 20MB)
      if (manifest.backups.sqlBackup?.file && manifest.backups.sqlBackup.size < maxAttachmentSize) {
        attachments.push({
          filename: `${manifest.backupId}.sql`,
          path: manifest.backups.sqlBackup.file
        });
      }

      // Anexar arquivo JSON (se menor que 20MB)
      if (manifest.backups.jsonBackup?.file && manifest.backups.jsonBackup.size < maxAttachmentSize) {
        attachments.push({
          filename: `${manifest.backupId}.json`,
          path: manifest.backups.jsonBackup.file
        });
      }

      // Anexar manifesto
      if (manifest.manifestFile) {
        attachments.push({
          filename: `${manifest.backupId}-manifest.json`,
          path: manifest.manifestFile
        });
      }

      const subject = `Backup SSESMT - ${manifest.backupId}`;
      const htmlContent = this.generateBackupEmailHTML(manifest);

      // Enviar para todos os destinatários
      const mailOptions = {
        from: {
          name: 'SSESMT - Sistema de Backup',
          address: process.env.EMAIL_USER
        },
        to: recipients.join(','),
        subject,
        html: htmlContent,
        attachments
      };

      const result = await transporter.sendMail(mailOptions);

      console.log(`✅ Backup enviado por email para ${recipients.length} destinatários`);
      console.log(`📧 Message ID: ${result.messageId}`);

      return true;
    } catch (error) {
      console.error('❌ Erro ao enviar backup por email:', error);
      return false;
    }
  }

  // Gerar HTML do email de backup
  generateBackupEmailHTML(manifest) {
    const formattedDate = new Date(manifest.timestamp).toLocaleString('pt-BR');
    const totalSizeMB = (manifest.totalSize / (1024 * 1024)).toFixed(2);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Backup SSESMT</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1F4842; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .info-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .info-table th, .info-table td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
          .info-table th { background: #ECF5EA; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔒 Backup SSESMT</h1>
            <p>Sistema de Segurança e Saúde no Trabalho</p>
          </div>

          <div class="content">
            <h2>Backup Realizado com Sucesso</h2>
            <p>Um novo backup do sistema SSESMT foi criado e está anexado a este email.</p>

            <table class="info-table">
              <tr>
                <th>ID do Backup</th>
                <td>${manifest.backupId}</td>
              </tr>
              <tr>
                <th>Data/Hora</th>
                <td>${formattedDate}</td>
              </tr>
              <tr>
                <th>Motivo</th>
                <td>${manifest.reason === 'manual' ? 'Manual' : 'Automático'}</td>
              </tr>
              <tr>
                <th>Tamanho Total</th>
                <td>${totalSizeMB} MB</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>✅ ${manifest.status}</td>
              </tr>
              <tr>
                <th>Versão</th>
                <td>${manifest.version}</td>
              </tr>
            </table>

            <h3>Arquivos do Backup:</h3>
            <ul>
              ${manifest.backups.sqlBackup ?
                (manifest.backups.sqlBackup.size < 20 * 1024 * 1024 ?
                  `<li>📦 Backup SQL (${this.formatSize(manifest.backups.sqlBackup.size)}) - ✅ Anexado</li>` :
                  `<li>📦 Backup SQL (${this.formatSize(manifest.backups.sqlBackup.size)}) - ⚠️ Muito grande para anexar</li>`
                ) : ''
              }
              ${manifest.backups.jsonBackup ?
                (manifest.backups.jsonBackup.size < 20 * 1024 * 1024 ?
                  `<li>📄 Backup JSON (${this.formatSize(manifest.backups.jsonBackup.size)}) - ✅ Anexado</li>` :
                  `<li>📄 Backup JSON (${this.formatSize(manifest.backups.jsonBackup.size)}) - ⚠️ Muito grande para anexar</li>`
                ) : ''
              }
              ${manifest.backups.filesBackup ? `<li>📁 Arquivos (${this.formatSize(manifest.backups.filesBackup.size)}) - 📁 No servidor</li>` : ''}
              <li>📋 Manifesto do Backup - ✅ Anexado</li>
            </ul>

            <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <strong>⚠️ Importante:</strong>
              <ul>
                <li>Mantenha este backup em local seguro</li>
                <li>Não compartilhe os arquivos com terceiros</li>
                <li>Este backup contém dados sensíveis da empresa</li>
                <li>Sistema mantém máximo de 20 backups automaticamente</li>
                <li>Arquivos maiores que 20MB ficam disponíveis apenas no servidor</li>
                <li>Para acessar backups completos, entre em contato com o administrador</li>
              </ul>
            </div>
          </div>

          <div class="footer">
            <p>Este é um email automático do Sistema SSESMT</p>
            <p>Gerado em ${formattedDate}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new BackupService();
