const { Storage } = require('@google-cloud/storage');
const AWS = require('aws-sdk');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const logger = require('../utils/logger');

/**
 * Serviço de backup em cloud
 * Suporta Google Cloud Storage e AWS S3
 */

class CloudBackupService {
  constructor() {
    this.isEnabled = false;
    this.provider = null;
    this.client = null;
    this.bucketName = null;
    this.backupPath = path.join(__dirname, '../../backups');
    
    this.initialize();
  }

  /**
   * Inicializar serviço de backup em cloud
   */
  async initialize() {
    try {
      // Verificar configuração do Google Cloud Storage
      if (process.env.GOOGLE_CLOUD_PROJECT_ID && process.env.GOOGLE_CLOUD_KEY_FILE) {
        this.provider = 'gcs';
        this.client = new Storage({
          projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
          keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE
        });
        this.bucketName = process.env.GOOGLE_CLOUD_BUCKET_NAME || 'ssesmt-backups';
        
        await this.ensureBucketExists();
        this.isEnabled = true;
        logger.info('Google Cloud Storage backup initialized');
        
      } else if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
        // Configurar AWS S3
        this.provider = 's3';
        AWS.config.update({
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
          region: process.env.AWS_REGION || 'us-east-1'
        });
        this.client = new AWS.S3();
        this.bucketName = process.env.AWS_S3_BUCKET_NAME || 'ssesmt-backups';
        
        await this.ensureBucketExists();
        this.isEnabled = true;
        logger.info('AWS S3 backup initialized');
        
      } else {
        logger.warn('Cloud backup not configured - using local backup only');
      }
      
      // Garantir que diretório de backup local existe
      await this.ensureLocalBackupDir();
      
    } catch (error) {
      logger.error('Failed to initialize cloud backup service', error);
    }
  }

  /**
   * Garantir que o bucket existe
   */
  async ensureBucketExists() {
    try {
      if (this.provider === 'gcs') {
        const [exists] = await this.client.bucket(this.bucketName).exists();
        if (!exists) {
          await this.client.createBucket(this.bucketName, {
            location: 'US',
            storageClass: 'STANDARD'
          });
          logger.info(`GCS bucket created: ${this.bucketName}`);
        }
        
      } else if (this.provider === 's3') {
        try {
          await this.client.headBucket({ Bucket: this.bucketName }).promise();
        } catch (error) {
          if (error.statusCode === 404) {
            await this.client.createBucket({
              Bucket: this.bucketName,
              CreateBucketConfiguration: {
                LocationConstraint: process.env.AWS_REGION || 'us-east-1'
              }
            }).promise();
            logger.info(`S3 bucket created: ${this.bucketName}`);
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      logger.error('Failed to ensure bucket exists', error);
      throw error;
    }
  }

  /**
   * Garantir que diretório de backup local existe
   */
  async ensureLocalBackupDir() {
    try {
      await fs.mkdir(this.backupPath, { recursive: true });
    } catch (error) {
      logger.error('Failed to create backup directory', error);
    }
  }

  /**
   * Criar backup do banco de dados
   */
  async createDatabaseBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `database-backup-${timestamp}.sql`;
    const localPath = path.join(this.backupPath, filename);

    try {
      // Criar dump do PostgreSQL
      const dbUrl = `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME}`;
      
      await execAsync(`pg_dump "${dbUrl}" > "${localPath}"`);
      
      logger.info(`Database backup created: ${filename}`);
      return { filename, localPath, size: (await fs.stat(localPath)).size };
      
    } catch (error) {
      logger.error('Failed to create database backup', error);
      throw error;
    }
  }

  /**
   * Criar backup de arquivos importantes
   */
  async createFilesBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `files-backup-${timestamp}.tar.gz`;
    const localPath = path.join(this.backupPath, filename);

    try {
      // Criar arquivo tar.gz com arquivos importantes
      const filesToBackup = [
        'uploads/',
        'logs/',
        '.env',
        'package.json',
        'package-lock.json'
      ].filter(file => {
        try {
          require('fs').accessSync(path.join(__dirname, '../../', file));
          return true;
        } catch {
          return false;
        }
      });

      if (filesToBackup.length > 0) {
        const tarCommand = `tar -czf "${localPath}" -C "${path.join(__dirname, '../../')}" ${filesToBackup.join(' ')}`;
        await execAsync(tarCommand);
        
        logger.info(`Files backup created: ${filename}`);
        return { filename, localPath, size: (await fs.stat(localPath)).size };
      } else {
        logger.warn('No files to backup');
        return null;
      }
      
    } catch (error) {
      logger.error('Failed to create files backup', error);
      throw error;
    }
  }

  /**
   * Upload de arquivo para cloud
   */
  async uploadToCloud(localPath, cloudFilename) {
    if (!this.isEnabled) {
      logger.warn('Cloud backup not enabled - skipping upload');
      return false;
    }

    try {
      if (this.provider === 'gcs') {
        await this.client.bucket(this.bucketName).upload(localPath, {
          destination: cloudFilename,
          metadata: {
            metadata: {
              uploadedAt: new Date().toISOString(),
              source: 'ssesmt-backup-service'
            }
          }
        });
        
      } else if (this.provider === 's3') {
        const fileContent = await fs.readFile(localPath);
        await this.client.upload({
          Bucket: this.bucketName,
          Key: cloudFilename,
          Body: fileContent,
          Metadata: {
            uploadedAt: new Date().toISOString(),
            source: 'ssesmt-backup-service'
          }
        }).promise();
      }

      logger.info(`File uploaded to cloud: ${cloudFilename}`);
      return true;
      
    } catch (error) {
      logger.error('Failed to upload to cloud', error);
      return false;
    }
  }

  /**
   * Executar backup completo
   */
  async performFullBackup() {
    const backupResults = {
      timestamp: new Date().toISOString(),
      database: null,
      files: null,
      cloudUploads: [],
      errors: []
    };

    try {
      logger.info('Starting full backup process...');

      // Backup do banco de dados
      try {
        backupResults.database = await this.createDatabaseBackup();
        
        // Upload para cloud
        if (this.isEnabled) {
          const uploaded = await this.uploadToCloud(
            backupResults.database.localPath,
            `database/${backupResults.database.filename}`
          );
          if (uploaded) {
            backupResults.cloudUploads.push(`database/${backupResults.database.filename}`);
          }
        }
      } catch (error) {
        backupResults.errors.push(`Database backup failed: ${error.message}`);
      }

      // Backup de arquivos
      try {
        backupResults.files = await this.createFilesBackup();
        
        if (backupResults.files && this.isEnabled) {
          const uploaded = await this.uploadToCloud(
            backupResults.files.localPath,
            `files/${backupResults.files.filename}`
          );
          if (uploaded) {
            backupResults.cloudUploads.push(`files/${backupResults.files.filename}`);
          }
        }
      } catch (error) {
        backupResults.errors.push(`Files backup failed: ${error.message}`);
      }

      // Limpeza de backups antigos locais (manter apenas os últimos 7 dias)
      await this.cleanupOldBackups();

      logger.info('Full backup process completed', {
        database: !!backupResults.database,
        files: !!backupResults.files,
        cloudUploads: backupResults.cloudUploads.length,
        errors: backupResults.errors.length
      });

      return backupResults;
      
    } catch (error) {
      logger.error('Full backup process failed', error);
      backupResults.errors.push(`Backup process failed: ${error.message}`);
      return backupResults;
    }
  }

  /**
   * Limpeza de backups antigos
   */
  async cleanupOldBackups(daysToKeep = 7) {
    try {
      const files = await fs.readdir(this.backupPath);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      for (const file of files) {
        const filePath = path.join(this.backupPath, file);
        const stats = await fs.stat(filePath);
        
        if (stats.mtime < cutoffDate) {
          await fs.unlink(filePath);
          logger.info(`Deleted old backup: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Failed to cleanup old backups', error);
    }
  }

  /**
   * Status do serviço
   */
  getStatus() {
    return {
      enabled: this.isEnabled,
      provider: this.provider,
      bucketName: this.bucketName,
      backupPath: this.backupPath
    };
  }
}

// Exportar instância singleton
const cloudBackupService = new CloudBackupService();

module.exports = cloudBackupService;
