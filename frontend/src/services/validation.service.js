import api from './api';

class ValidationService {
  /**
   * Validar documento por código público
   * @param {string} codigo - Código de validação do documento
   * @returns {Promise<Object>} Resultado da validação
   */
  async validateDocument(codigo) {
    try {
      const response = await api.get(`/public/validate/${codigo}`);
      return response.data;
    } catch (error) {
      // Se for erro 404, retornar estrutura padrão
      if (error.response?.status === 404) {
        return {
          success: false,
          message: error.response.data?.message || 'Documento não encontrado',
          data: {
            valid: false,
            verification: {
              status: 'INVÁLIDO',
              message: error.response.data?.message || 'Código de validação não encontrado',
              verifiedAt: new Date().toISOString()
            }
          }
        };
      }

      // Para outros erros, propagar
      throw error;
    }
  }

  /**
   * Verificar se um código tem formato válido
   * @param {string} codigo - Código para verificar
   * @returns {boolean} True se o formato for válido
   */
  isValidCodeFormat(codigo) {
    if (!codigo || typeof codigo !== 'string') return false;
    
    // Verificar se é UUID ou hash SHA-256
    const uuidRegex = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
    const hashRegex = /^[a-f0-9]{64}$/i;
    
    return uuidRegex.test(codigo) || hashRegex.test(codigo);
  }

  /**
   * Gerar URL de validação para um código
   * @param {string} codigo - Código de validação
   * @returns {string} URL completa para validação
   */
  getValidationUrl(codigo) {
    const baseUrl = window.location.origin;
    return `${baseUrl}/validar/${codigo}`;
  }

  /**
   * Gerar URL de validação para QR Code
   * @param {string} codigo - Código de validação
   * @returns {string} URL otimizada para QR Code
   */
  getQRCodeUrl(codigo) {
    // Para QR Code, usar URL mais curta se possível
    return this.getValidationUrl(codigo);
  }
}

export default new ValidationService();
