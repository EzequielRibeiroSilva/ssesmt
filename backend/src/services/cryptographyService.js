const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Serviço de Criptografia para dados sensíveis
 * Implementa AES-256-GCM com rotação de chaves e auditoria completa
 */
class CryptographyService {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyLength = 32; // 256 bits
    this.ivLength = 16; // 128 bits
    this.saltLength = 32; // 256 bits
    this.tagLength = 16; // 128 bits
    this.iterations = 100000; // PBKDF2 iterations
    
    // Cache de chaves para performance
    this.keyCache = new Map();
    this.currentKeyVersion = 1;
    
    // Inicializar chaves
    this.initializeKeys();
  }

  /**
   * Inicializar sistema de chaves
   */
  initializeKeys() {
    try {
      // Chave mestra do ambiente
      this.masterKey = process.env.ENCRYPTION_MASTER_KEY;
      
      if (!this.masterKey) {
        console.warn('⚠️ ENCRYPTION_MASTER_KEY não encontrada. Gerando chave temporária para desenvolvimento.');
        this.masterKey = this.generateRandomKey().toString('hex');
        console.log(`🔑 Chave temporária gerada: ${this.masterKey}`);
        console.log('⚠️ IMPORTANTE: Configure ENCRYPTION_MASTER_KEY em produção!');
      }

      // Carregar versão atual da chave
      this.currentKeyVersion = parseInt(process.env.ENCRYPTION_KEY_VERSION) || 1;
      
      console.log(`🔐 CryptographyService inicializado - Versão da chave: ${this.currentKeyVersion}`);
    } catch (error) {
      console.error('❌ Erro ao inicializar CryptographyService:', error);
      throw error;
    }
  }

  /**
   * Gerar chave aleatória
   */
  generateRandomKey() {
    return crypto.randomBytes(this.keyLength);
  }

  /**
   * Gerar salt aleatório
   */
  generateSalt() {
    return crypto.randomBytes(this.saltLength);
  }

  /**
   * Gerar IV aleatório
   */
  generateIV() {
    return crypto.randomBytes(this.ivLength);
  }

  /**
   * Derivar chave específica usando PBKDF2
   */
  deriveKey(salt, keyVersion = this.currentKeyVersion) {
    const cacheKey = `${keyVersion}_${salt.toString('hex')}`;
    
    // Verificar cache
    if (this.keyCache.has(cacheKey)) {
      return this.keyCache.get(cacheKey);
    }

    // Derivar nova chave
    const derivedKey = crypto.pbkdf2Sync(
      this.masterKey,
      salt,
      this.iterations,
      this.keyLength,
      'sha256'
    );

    // Armazenar no cache (máximo 100 chaves)
    if (this.keyCache.size >= 100) {
      const firstKey = this.keyCache.keys().next().value;
      this.keyCache.delete(firstKey);
    }
    
    this.keyCache.set(cacheKey, derivedKey);
    return derivedKey;
  }

  /**
   * Criptografar dados
   */
  encrypt(data, keyVersion = this.currentKeyVersion) {
    try {
      if (!data || data === null || data === undefined) {
        return null;
      }

      // Converter para string se necessário
      const plaintext = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Gerar salt e IV únicos
      const salt = this.generateSalt();
      const iv = this.generateIV();
      
      // Derivar chave específica
      const key = this.deriveKey(salt, keyVersion);
      
      // Criar cipher
      const cipher = crypto.createCipher(this.algorithm, key);
      cipher.setAAD(Buffer.from(keyVersion.toString())); // Additional Authenticated Data
      
      // Criptografar
      let encrypted = cipher.update(plaintext, 'utf8');
      encrypted = Buffer.concat([encrypted, cipher.final()]);
      
      // Obter tag de autenticação
      const tag = cipher.getAuthTag();
      
      // Combinar todos os componentes
      const result = {
        encrypted: encrypted.toString('base64'),
        salt: salt.toString('base64'),
        iv: iv.toString('base64'),
        tag: tag.toString('base64'),
        keyVersion: keyVersion,
        algorithm: this.algorithm
      };

      return JSON.stringify(result);
    } catch (error) {
      console.error('❌ Erro ao criptografar dados:', error);
      throw new Error('Falha na criptografia');
    }
  }

  /**
   * Descriptografar dados
   */
  decrypt(encryptedData, keyVersion = null) {
    try {
      if (!encryptedData || encryptedData === null) {
        return null;
      }

      // Parse dos dados criptografados
      let parsedData;
      try {
        parsedData = JSON.parse(encryptedData);
      } catch (e) {
        // Se não conseguir fazer parse, pode ser dado não criptografado
        console.warn('⚠️ Dados não estão no formato criptografado esperado');
        return encryptedData;
      }

      const {
        encrypted,
        salt,
        iv,
        tag,
        keyVersion: dataKeyVersion,
        algorithm
      } = parsedData;

      // Usar versão da chave dos dados ou fornecida
      const useKeyVersion = keyVersion || dataKeyVersion || this.currentKeyVersion;
      
      // Converter de base64
      const encryptedBuffer = Buffer.from(encrypted, 'base64');
      const saltBuffer = Buffer.from(salt, 'base64');
      const ivBuffer = Buffer.from(iv, 'base64');
      const tagBuffer = Buffer.from(tag, 'base64');
      
      // Derivar chave
      const key = this.deriveKey(saltBuffer, useKeyVersion);
      
      // Criar decipher
      const decipher = crypto.createDecipher(algorithm || this.algorithm, key);
      decipher.setAAD(Buffer.from(useKeyVersion.toString()));
      decipher.setAuthTag(tagBuffer);
      
      // Descriptografar
      let decrypted = decipher.update(encryptedBuffer);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      
      return decrypted.toString('utf8');
    } catch (error) {
      console.error('❌ Erro ao descriptografar dados:', error);
      console.error('Dados problemáticos:', encryptedData?.substring(0, 100) + '...');
      
      // Em caso de erro, retornar dados originais (pode ser dado não criptografado)
      return encryptedData;
    }
  }

  /**
   * Verificar se dados estão criptografados
   */
  isEncrypted(data) {
    if (!data || typeof data !== 'string') {
      return false;
    }

    try {
      const parsed = JSON.parse(data);
      return parsed.encrypted && parsed.salt && parsed.iv && parsed.tag && parsed.keyVersion;
    } catch (e) {
      return false;
    }
  }

  /**
   * Criptografar objeto com campos específicos
   */
  encryptObject(obj, fieldsToEncrypt = []) {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const result = { ...obj };
    
    for (const field of fieldsToEncrypt) {
      if (result[field] && !this.isEncrypted(result[field])) {
        result[field] = this.encrypt(result[field]);
      }
    }

    return result;
  }

  /**
   * Descriptografar objeto com campos específicos
   */
  decryptObject(obj, fieldsToDecrypt = []) {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const result = { ...obj };
    
    for (const field of fieldsToDecrypt) {
      if (result[field] && this.isEncrypted(result[field])) {
        result[field] = this.decrypt(result[field]);
      }
    }

    return result;
  }

  /**
   * Rotacionar chaves (incrementar versão)
   */
  rotateKeys() {
    try {
      this.currentKeyVersion += 1;
      this.keyCache.clear(); // Limpar cache
      
      console.log(`🔄 Chaves rotacionadas - Nova versão: ${this.currentKeyVersion}`);
      
      // Em produção, salvar nova versão no banco ou arquivo de configuração
      return this.currentKeyVersion;
    } catch (error) {
      console.error('❌ Erro ao rotacionar chaves:', error);
      throw error;
    }
  }

  /**
   * Obter estatísticas do serviço
   */
  getStats() {
    return {
      currentKeyVersion: this.currentKeyVersion,
      cachedKeys: this.keyCache.size,
      algorithm: this.algorithm,
      keyLength: this.keyLength,
      initialized: !!this.masterKey
    };
  }

  /**
   * Validar integridade dos dados criptografados
   */
  validateIntegrity(encryptedData) {
    try {
      if (!this.isEncrypted(encryptedData)) {
        return { valid: false, reason: 'Dados não estão criptografados' };
      }

      // Tentar descriptografar
      const decrypted = this.decrypt(encryptedData);
      
      if (decrypted === null || decrypted === encryptedData) {
        return { valid: false, reason: 'Falha na descriptografia' };
      }

      return { valid: true, reason: 'Dados íntegros' };
    } catch (error) {
      return { valid: false, reason: error.message };
    }
  }
}

// Singleton instance
const cryptographyService = new CryptographyService();

module.exports = cryptographyService;
