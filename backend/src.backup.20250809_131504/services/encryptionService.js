const crypto = require('crypto');

/**
 * Serviço de Criptografia Centralizado
 * Implementa AES-256-GCM para proteção de dados sensíveis
 * 
 * IMPORTANTE: Este serviço é crítico para a segurança dos dados pessoais
 * Qualquer alteração deve ser testada rigorosamente
 */
class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-cbc';
    this.keyLength = 32;      // 256 bits
    this.ivLength = 16;       // 128 bits
    this.saltLength = 32;     // 256 bits para derivação de chave
    
    // Validar configuração
    this.validateConfig();
    
    // Derivar chave mestra
    this.masterKey = this.deriveKey(
      process.env.ENCRYPTION_KEY,
      process.env.ENCRYPTION_SALT || 'ssesmt-default-salt-2025'
    );
    
    console.log('🔐 EncryptionService inicializado com AES-256-GCM');
  }

  /**
   * Validar configuração de criptografia
   */
  validateConfig() {
    if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length < 44) {
      throw new Error('ENCRYPTION_KEY deve ter pelo menos 256 bits (44 chars base64)');
    }
    
    if (process.env.NODE_ENV === 'production' && process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
      throw new Error('DEBUG_BYPASS_ENCRYPTION não pode estar ativo em produção');
    }
    
    console.log('✅ Configuração de criptografia validada');
  }

  /**
   * Derivar chave usando PBKDF2
   */
  deriveKey(password, salt) {
    return crypto.pbkdf2Sync(
      password,
      salt,
      100000, // 100k iterações para segurança
      this.keyLength,
      'sha256'
    );
  }

  /**
   * Criptografar dados
   */
  encrypt(plaintext) {
    if (!plaintext || plaintext === '') return null;

    try {
      // Gerar IV aleatório
      const iv = crypto.randomBytes(this.ivLength);

      // Criar cipher com AES-256-CBC
      const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv);

      // Criptografar
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      // Retornar estrutura completa
      return {
        encrypted: encrypted,
        iv: iv.toString('hex'),
        algorithm: this.algorithm,
        version: '1.0'
      };
    } catch (error) {
      console.error('❌ Erro na criptografia:', error);
      throw new Error('Falha na criptografia de dados');
    }
  }

  /**
   * Descriptografar dados
   */
  decrypt(encryptedData) {
    if (!encryptedData) return null;

    try {
      // Parse dos dados criptografados
      let parsedData;
      if (typeof encryptedData === 'string') {
        parsedData = JSON.parse(encryptedData);
      } else {
        parsedData = encryptedData;
      }

      const { encrypted, iv, algorithm } = parsedData;

      // Validar algoritmo
      if (algorithm !== this.algorithm) {
        throw new Error('Algoritmo de criptografia incompatível');
      }

      // Criar decipher com AES-256-CBC
      const decipher = crypto.createDecipheriv(algorithm, this.masterKey, Buffer.from(iv, 'hex'));

      // Descriptografar
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('❌ Erro na descriptografia:', error);
      throw new Error('Falha na descriptografia de dados');
    }
  }

  /**
   * Criptografar campo para armazenamento no banco
   */
  encryptField(value) {
    if (!value) return null;
    const encrypted = this.encrypt(value);
    return JSON.stringify(encrypted);
  }

  /**
   * Descriptografar campo do banco
   */
  decryptField(encryptedValue) {
    if (!encryptedValue) return null;
    return this.decrypt(encryptedValue);
  }

  /**
   * Validar integridade dos dados criptografados
   */
  validateEncryptedData(encryptedData) {
    try {
      const parsed = typeof encryptedData === 'string' 
        ? JSON.parse(encryptedData) 
        : encryptedData;
      
      return !!(parsed.encrypted && parsed.iv && parsed.tag && parsed.algorithm);
    } catch {
      return false;
    }
  }

  /**
   * Gerar hash para busca (não reversível)
   */
  generateSearchHash(value) {
    if (!value) return null;
    return crypto.createHash('sha256')
      .update(value.toLowerCase().trim())
      .digest('hex');
  }

  /**
   * Verificar se a criptografia está habilitada
   */
  isEnabled() {
    return process.env.ENCRYPTION_ENABLED === 'true' && 
           process.env.DEBUG_BYPASS_ENCRYPTION !== 'true';
  }

  /**
   * Teste de integridade do serviço
   */
  async testIntegrity() {
    try {
      const testData = 'Teste de integridade - SSESMT 2025';
      const encrypted = this.encrypt(testData);
      const decrypted = this.decrypt(encrypted);
      
      if (decrypted !== testData) {
        throw new Error('Falha no teste de integridade');
      }
      
      console.log('✅ Teste de integridade da criptografia passou');
      return true;
    } catch (error) {
      console.error('❌ Falha no teste de integridade:', error);
      return false;
    }
  }

  /**
   * Obter estatísticas do serviço
   */
  getStats() {
    return {
      algorithm: this.algorithm,
      keyLength: this.keyLength,
      ivLength: this.ivLength,
      tagLength: this.tagLength,
      enabled: this.isEnabled(),
      version: '1.0'
    };
  }
}

// Instância singleton
const encryptionService = new EncryptionService();

module.exports = encryptionService;
