const crypto = require('crypto');

class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-cbc';
    this.keyLength = 32;
    this.ivLength = 16;

    // Validar se a chave de criptografia existe
    if (!process.env.ENCRYPTION_KEY) {
      throw new Error('ENCRYPTION_KEY não configurada nas variáveis de ambiente');
    }

    this.key = this.deriveKey(process.env.ENCRYPTION_KEY);
  }

  /**
   * Deriva uma chave segura a partir da chave base
   */
  deriveKey(password) {
    return crypto.scryptSync(password, 'ssesmt-salt', this.keyLength);
  }

  /**
   * Criptografa um texto
   * @param {string} text - Texto a ser criptografado
   * @returns {string|null} - Texto criptografado em formato JSON ou null
   */
  encrypt(text) {
    if (!text || typeof text !== 'string') return null;

    try {
      const iv = crypto.randomBytes(this.ivLength);
      const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      // Retornar como string JSON para armazenar no banco
      return JSON.stringify({
        encrypted,
        iv: iv.toString('hex')
      });
    } catch (error) {
      console.error('Erro ao criptografar:', error);
      return null;
    }
  }

  /**
   * Descriptografa um texto
   * @param {string} encryptedData - Dados criptografados em formato JSON
   * @returns {string|null} - Texto descriptografado ou null
   */
  decrypt(encryptedData) {
    if (!encryptedData || typeof encryptedData !== 'string') return null;

    try {
      // Verificar se é um JSON válido (dados criptografados) ou texto plano (dados antigos)
      let data;
      try {
        data = JSON.parse(encryptedData);
      } catch (parseError) {
        // Se não conseguir fazer parse, é um dado antigo em texto plano
        return encryptedData;
      }

      const { encrypted, iv } = data;

      // Verificar se tem todos os campos necessários
      if (!encrypted || !iv) {
        return encryptedData; // Retornar como texto plano se não tiver estrutura correta
      }

      const decipher = crypto.createDecipheriv(this.algorithm, this.key, Buffer.from(iv, 'hex'));

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('Erro ao descriptografar:', error);
      // Em caso de erro, retornar o valor original (compatibilidade com dados antigos)
      return encryptedData;
    }
  }

  /**
   * Método estático para uso direto nos modelos
   */
  static encryptField(value) {
    if (!value) return null;
    const service = new EncryptionService();
    return service.encrypt(value);
  }

  /**
   * Método estático para uso direto nos modelos
   */
  static decryptField(value) {
    if (!value) return null;
    const service = new EncryptionService();
    return service.decrypt(value);
  }
}

module.exports = EncryptionService;
