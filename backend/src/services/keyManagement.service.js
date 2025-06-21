const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const { KeyRotation, User } = require('../models');
const logger = require('../utils/logger');

class KeyManagementService {
  constructor() {
    this.envPath = path.join(__dirname, '../../.env');
  }

  /**
   * Gerar nova chave JWT
   */
  generateJWTKey() {
    return crypto.randomBytes(64).toString('base64');
  }

  /**
   * Gerar nova chave de criptografia
   */
  generateEncryptionKey() {
    return crypto.randomBytes(64).toString('base64');
  }

  /**
   * Calcular hash SHA-256 de uma chave
   */
  calculateKeyHash(key) {
    return crypto.createHash('sha256').update(key).digest('hex');
  }

  /**
   * Ler arquivo .env atual
   */
  async readEnvFile() {
    try {
      const content = await fs.readFile(this.envPath, 'utf8');
      return content;
    } catch (error) {
      logger.error('Erro ao ler arquivo .env:', error);
      throw new Error('Não foi possível ler o arquivo de configuração');
    }
  }

  /**
   * Escrever novo arquivo .env
   */
  async writeEnvFile(content) {
    try {
      await fs.writeFile(this.envPath, content, 'utf8');
    } catch (error) {
      logger.error('Erro ao escrever arquivo .env:', error);
      throw new Error('Não foi possível atualizar o arquivo de configuração');
    }
  }

  /**
   * Atualizar chave no conteúdo do .env
   */
  updateKeyInEnvContent(content, keyName, newValue) {
    const regex = new RegExp(`^${keyName}=.*$`, 'm');
    if (regex.test(content)) {
      return content.replace(regex, `${keyName}=${newValue}`);
    } else {
      return content + `\n${keyName}=${newValue}`;
    }
  }

  /**
   * Validar se as novas chaves funcionam
   */
  async validateNewKeys(jwtKey, encryptionKey) {
    const validations = {
      jwtKeyValid: false,
      encryptionKeyValid: false,
      databaseConnection: false,
      errors: []
    };

    try {
      // Validar chave JWT
      if (jwtKey) {
        const jwt = require('jsonwebtoken');
        const testPayload = { test: true, timestamp: Date.now() };
        const token = jwt.sign(testPayload, jwtKey, { expiresIn: '1m' });
        const decoded = jwt.verify(token, jwtKey);
        validations.jwtKeyValid = decoded.test === true;
      } else {
        validations.jwtKeyValid = true; // Se não foi alterada, considera válida
      }

      // Validar chave de criptografia
      if (encryptionKey) {
        const testData = 'test-encryption-data';
        const key = crypto.scryptSync(encryptionKey, 'salt', 32);
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
        let encrypted = cipher.update(testData, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        validations.encryptionKeyValid = decrypted === testData;
      } else {
        validations.encryptionKeyValid = true; // Se não foi alterada, considera válida
      }

      // Validar conexão com banco
      const { sequelize } = require('../models');
      await sequelize.authenticate();
      validations.databaseConnection = true;

    } catch (error) {
      validations.errors.push(error.message);
      logger.error('Erro na validação das chaves:', error);
    }

    return validations;
  }

  /**
   * Rotacionar chaves de segurança
   */
  async rotateKeys(userId, keyTypes = ['jwt', 'encryption'], ipAddress, userAgent) {
    const startTime = Date.now();
    let rollbackData = null;
    let newJWTKey = null;
    let newEncryptionKey = null;

    try {
      logger.info(`🔄 Iniciando rotação de chaves para usuário ${userId}`);

      // Ler configuração atual
      const currentEnvContent = await this.readEnvFile();
      rollbackData = { envContent: currentEnvContent };

      // Gerar novas chaves
      if (keyTypes.includes('jwt')) {
        newJWTKey = this.generateJWTKey();
        logger.info('🔑 Nova chave JWT gerada');
      }

      if (keyTypes.includes('encryption')) {
        newEncryptionKey = this.generateEncryptionKey();
        logger.info('🔐 Nova chave de criptografia gerada');
      }

      // Validar novas chaves
      logger.info('🧪 Validando novas chaves...');
      const validations = await this.validateNewKeys(newJWTKey, newEncryptionKey);

      if (!validations.jwtKeyValid || !validations.encryptionKeyValid || !validations.databaseConnection) {
        throw new Error(`Validação falhou: ${validations.errors.join(', ')}`);
      }

      // Atualizar arquivo .env com transição suave
      let newEnvContent = currentEnvContent;

      if (newJWTKey) {
        // Preservar chave atual como anterior
        const currentJWTKey = process.env.JWT_SECRET;
        newEnvContent = this.updateKeyInEnvContent(newEnvContent, 'JWT_SECRET_PREVIOUS', currentJWTKey);
        newEnvContent = this.updateKeyInEnvContent(newEnvContent, 'JWT_SECRET', newJWTKey);
      }

      if (newEncryptionKey) {
        newEnvContent = this.updateKeyInEnvContent(newEnvContent, 'ENCRYPTION_KEY', newEncryptionKey);
      }

      await this.writeEnvFile(newEnvContent);

      // Atualizar variáveis de ambiente em runtime
      if (newJWTKey) {
        process.env.JWT_SECRET_PREVIOUS = process.env.JWT_SECRET;
        process.env.JWT_SECRET = newJWTKey;
      }

      if (newEncryptionKey) {
        process.env.ENCRYPTION_KEY = newEncryptionKey;
      }

      // CRÍTICO: Forçar recarga da configuração do Passport com novas chaves
      await this.reloadPassportConfiguration();
      logger.info('🔄 Configuração do Passport recarregada com novas chaves');

      // Registrar no histórico
      const executionTime = Date.now() - startTime;
      const keyRotation = await KeyRotation.create({
        executedBy: userId,
        keyType: keyTypes.length === 1 ? keyTypes[0] : 'both',
        jwtKeyHash: newJWTKey ? this.calculateKeyHash(newJWTKey) : null,
        encryptionKeyHash: newEncryptionKey ? this.calculateKeyHash(newEncryptionKey) : null,
        status: 'success',
        validationResults: validations,
        rollbackData,
        executionTime,
        ipAddress,
        userAgent
      });

      logger.info(`✅ Rotação de chaves concluída com sucesso em ${executionTime}ms`);

      return {
        success: true,
        rotationId: keyRotation.id,
        executionTime,
        keysRotated: keyTypes,
        validations
      };

    } catch (error) {
      logger.error('❌ Erro na rotação de chaves:', error);

      // Rollback em caso de erro
      if (rollbackData) {
        try {
          await this.writeEnvFile(rollbackData.envContent);
          logger.info('🔄 Rollback realizado com sucesso');
        } catch (rollbackError) {
          logger.error('❌ Erro no rollback:', rollbackError);
        }
      }

      // Registrar erro no histórico
      const executionTime = Date.now() - startTime;
      await KeyRotation.create({
        executedBy: userId,
        keyType: keyTypes.length === 1 ? keyTypes[0] : 'both',
        status: 'error',
        errorMessage: error.message,
        rollbackData,
        executionTime,
        ipAddress,
        userAgent
      });

      throw error;
    }
  }

  /**
   * Obter histórico de rotações
   */
  async getRotationHistory(page = 1, limit = 10) {
    try {
      const offset = (page - 1) * limit;

      const { rows: rotations, count: total } = await KeyRotation.findAndCountAll({
        include: [
          {
            model: User,
            as: 'executor',
            attributes: ['id', 'email', 'name']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit,
        offset
      });

      return {
        rotations,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Erro ao obter histórico de rotações:', error);
      throw error;
    }
  }

  /**
   * Obter status atual das chaves
   */
  async getKeysStatus() {
    try {
      const lastRotations = await KeyRotation.findAll({
        where: { status: 'success' },
        order: [['createdAt', 'DESC']],
        limit: 2
      });

      const jwtRotation = lastRotations.find(r => r.keyType === 'jwt' || r.keyType === 'both');
      const encryptionRotation = lastRotations.find(r => r.keyType === 'encryption' || r.keyType === 'both');

      return {
        jwtKey: {
          lastRotation: jwtRotation?.createdAt || null,
          hash: jwtRotation?.jwtKeyHash || null
        },
        encryptionKey: {
          lastRotation: encryptionRotation?.createdAt || null,
          hash: encryptionRotation?.encryptionKeyHash || null
        }
      };
    } catch (error) {
      logger.error('Erro ao obter status das chaves:', error);
      throw error;
    }
  }

  /**
   * Recarregar configuração do Passport com novas chaves JWT
   * CRÍTICO: Este método força o Passport a usar as novas chaves sem reiniciar o servidor
   */
  async reloadPassportConfiguration() {
    try {
      logger.info('🔄 Iniciando recarga da configuração do Passport...');

      // Limpar cache do módulo passport
      const passportConfigPath = require.resolve('../config/passport');
      delete require.cache[passportConfigPath];

      // Recarregar configuração do passport
      require('../config/passport');

      logger.info('✅ Configuração do Passport recarregada com sucesso');
    } catch (error) {
      logger.error('❌ Erro ao recarregar configuração do Passport:', error);
      throw error;
    }
  }
}

module.exports = new KeyManagementService();
