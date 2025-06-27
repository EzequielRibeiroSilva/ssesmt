import api from './api';

class CaepiService {
  /**
   * Busca um certificado por número do CA
   */
  async searchCertificate(ca) {
    try {
      const response = await api.get(`/caepi/search/${ca}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar certificado:', error);
      throw error;
    }
  }

  /**
   * Valida um certificado por número do CA
   */
  async validateCertificate(ca) {
    try {
      const response = await api.get(`/caepi/validate/${ca}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao validar certificado:', error);
      throw error;
    }
  }

  /**
   * Valida todos os EPIs cadastrados da empresa
   */
  async validateCompanyEquipments() {
    try {
      const response = await api.get('/caepi/validate-company-equipments');
      return response.data;
    } catch (error) {
      console.error('Erro ao validar EPIs da empresa:', error);
      throw error;
    }
  }

  /**
   * Força atualização manual dos dados CAEPI
   */
  async forceUpdate() {
    try {
      const response = await api.post('/caepi/force-update');
      return response.data;
    } catch (error) {
      console.error('Erro ao forçar atualização:', error);
      throw error;
    }
  }

  /**
   * Retorna status do sistema CAEPI
   */
  async getStatus() {
    try {
      const response = await api.get('/caepi/status');
      return response.data;
    } catch (error) {
      console.error('Erro ao obter status:', error);
      throw error;
    }
  }

  /**
   * Busca certificados com filtros
   */
  async searchCertificates(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params.append(key, filters[key]);
        }
      });

      const response = await api.get(`/caepi/certificates?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar certificados:', error);
      throw error;
    }
  }

  /**
   * Formata a data de validade para exibição
   */
  formatValidityDate(date) {
    if (!date) return 'Não informado';
    
    try {
      return new Date(date).toLocaleDateString('pt-BR');
    } catch (error) {
      return 'Data inválida';
    }
  }

  /**
   * Retorna a cor do status baseado na validação
   */
  getStatusColor(validation) {
    if (!validation) return 'gray';
    
    switch (validation.status) {
      case 'VALID':
        return 'green';
      case 'EXPIRED':
        return 'red';
      case 'INACTIVE':
        return 'orange';
      case 'NOT_FOUND':
        return 'gray';
      case 'ERROR':
        return 'red';
      default:
        return 'gray';
    }
  }

  /**
   * Retorna o texto do status em português
   */
  getStatusText(validation) {
    if (!validation) return 'Desconhecido';
    
    switch (validation.status) {
      case 'VALID':
        return 'Válido';
      case 'EXPIRED':
        return 'Vencido';
      case 'INACTIVE':
        return 'Inativo';
      case 'NOT_FOUND':
        return 'Não encontrado';
      case 'ERROR':
        return 'Erro na validação';
      default:
        return 'Desconhecido';
    }
  }

  /**
   * Retorna o ícone apropriado para o status
   */
  getStatusIcon(validation) {
    if (!validation) return 'help-circle';
    
    switch (validation.status) {
      case 'VALID':
        return 'check-circle';
      case 'EXPIRED':
        return 'x-circle';
      case 'INACTIVE':
        return 'alert-circle';
      case 'NOT_FOUND':
        return 'search';
      case 'ERROR':
        return 'alert-triangle';
      default:
        return 'help-circle';
    }
  }

  /**
   * Verifica se o certificado está próximo do vencimento (30 dias)
   */
  isNearExpiry(certificate) {
    if (!certificate || !certificate.validade) return false;
    
    const expiryDate = new Date(certificate.validade);
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
    
    return expiryDate <= thirtyDaysFromNow && expiryDate > now;
  }

  /**
   * Calcula dias até o vencimento
   */
  getDaysUntilExpiry(certificate) {
    if (!certificate || !certificate.validade) return null;
    
    const expiryDate = new Date(certificate.validade);
    const now = new Date();
    const diffTime = expiryDate - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }
}

export default new CaepiService();
