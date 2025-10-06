/**
 * Utilitários de formatação para a aplicação SSESMT
 */

/**
 * Formatar CNPJ para exibição
 * @param {string} cnpj - CNPJ sem formatação (apenas números)
 * @returns {string} CNPJ formatado (XX.XXX.XXX/XXXX-XX)
 */
export const formatCNPJ = (cnpj) => {
  if (!cnpj) return '';

  // Remove todos os caracteres não numéricos
  const cleanCNPJ = cnpj.toString().replace(/\D/g, '');

  // Se tem exatamente 14 dígitos, formatar normalmente
  if (cleanCNPJ.length === 14) {
    return cleanCNPJ.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }

  // Se tem mais de 14 dígitos, pegar os últimos 14 dígitos
  if (cleanCNPJ.length > 14) {
    const last14Digits = cleanCNPJ.slice(-14);
    return last14Digits.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }

  // Se tem menos de 14 dígitos, retornar sem formatação
  return cnpj;
};

/**
 * Remover formatação do CNPJ (manter apenas números)
 * @param {string} cnpj - CNPJ formatado
 * @returns {string} CNPJ apenas com números
 */
export const unformatCNPJ = (cnpj) => {
  if (!cnpj) return '';
  return cnpj.toString().replace(/\D/g, '');
};

/**
 * Validar formato de CNPJ
 * @param {string} cnpj - CNPJ para validar
 * @returns {boolean} true se válido
 */
export const isValidCNPJFormat = (cnpj) => {
  if (!cnpj) return false;
  const cleanCNPJ = unformatCNPJ(cnpj);
  return cleanCNPJ.length === 14;
};

/**
 * Formatar CPF para exibição
 * @param {string} cpf - CPF sem formatação (apenas números)
 * @returns {string} CPF formatado (XXX.XXX.XXX-XX)
 */
export const formatCPF = (cpf) => {
  if (!cpf) return '';
  
  // Remove todos os caracteres não numéricos
  const cleanCPF = cpf.toString().replace(/\D/g, '');
  
  // Verifica se tem 11 dígitos
  if (cleanCPF.length !== 11) return cpf;
  
  // Aplica a máscara XXX.XXX.XXX-XX
  return cleanCPF.replace(
    /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
    '$1.$2.$3-$4'
  );
};

/**
 * Formatar telefone para exibição
 * @param {string} phone - Telefone sem formatação
 * @returns {string} Telefone formatado
 */
export const formatPhone = (phone) => {
  if (!phone) return '';
  
  const cleanPhone = phone.toString().replace(/\D/g, '');
  
  // Celular (11 dígitos): (XX) XXXXX-XXXX
  if (cleanPhone.length === 11) {
    return cleanPhone.replace(
      /^(\d{2})(\d{5})(\d{4})$/,
      '($1) $2-$3'
    );
  }
  
  // Fixo (10 dígitos): (XX) XXXX-XXXX
  if (cleanPhone.length === 10) {
    return cleanPhone.replace(
      /^(\d{2})(\d{4})(\d{4})$/,
      '($1) $2-$3'
    );
  }
  
  return phone;
};

/**
 * Formatar CEP para exibição
 * @param {string} cep - CEP sem formatação
 * @returns {string} CEP formatado (XXXXX-XXX)
 */
export const formatCEP = (cep) => {
  if (!cep) return '';
  
  const cleanCEP = cep.toString().replace(/\D/g, '');
  
  if (cleanCEP.length === 8) {
    return cleanCEP.replace(/^(\d{5})(\d{3})$/, '$1-$2');
  }
  
  return cep;
};

/**
 * Formatar data para exibição brasileira
 * @param {string|Date} date - Data para formatar
 * @returns {string} Data formatada (DD/MM/AAAA)
 */
export const formatDate = (date) => {
  if (!date) return '';

  // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
  if (typeof date === 'string') {
    // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split('-');
      return `${day}/${month}/${year}`;
    }

    // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
    if (/^\d{4}-\d{2}-\d{2}T/.test(date)) {
      const [datePart] = date.split('T');
      const [year, month, day] = datePart.split('-');
      return `${day}/${month}/${year}`;
    }
  }

  // Fallback para Date objects (usar com cuidado devido a timezone)
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return date;

  // CORREÇÃO: Usar UTC para evitar conversões de timezone
  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');

  return `${day}/${month}/${year}`;
};

/**
 * Formatar data e hora para exibição brasileira
 * @param {string|Date} datetime - Data/hora para formatar
 * @returns {string} Data/hora formatada (DD/MM/AAAA HH:MM)
 */
export const formatDateTime = (datetime) => {
  if (!datetime) return '';

  // CORREÇÃO: Priorizar strings para evitar problemas de timezone
  if (typeof datetime === 'string') {
    // String DATEONLY (YYYY-MM-DD) - adicionar horário padrão
    if (/^\d{4}-\d{2}-\d{2}$/.test(datetime)) {
      const [year, month, day] = datetime.split('-');
      return `${day}/${month}/${year} 00:00`;
    }

    // String com horário ISO (YYYY-MM-DDTHH:mm:ss) - processar sem timezone
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(datetime)) {
      const [datePart, timePart] = datetime.split('T');
      const [year, month, day] = datePart.split('-');
      const [hour, minute] = timePart.split(':');
      return `${day}/${month}/${year} ${hour}:${minute}`;
    }
  }

  // Fallback para Date objects (usar UTC para evitar timezone)
  const dateObj = new Date(datetime);
  if (isNaN(dateObj.getTime())) return datetime;

  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  const hour = String(dateObj.getUTCHours()).padStart(2, '0');
  const minute = String(dateObj.getUTCMinutes()).padStart(2, '0');

  return `${day}/${month}/${year} ${hour}:${minute}`;
};

/**
 * Formatar moeda brasileira
 * @param {number} value - Valor para formatar
 * @returns {string} Valor formatado (R$ X.XXX,XX)
 */
export const formatCurrency = (value) => {
  if (value === null || value === undefined || isNaN(value)) return 'R$ 0,00';
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

/**
 * Formatar número com separadores de milhares
 * @param {number} value - Número para formatar
 * @returns {string} Número formatado
 */
export const formatNumber = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '0';

  return new Intl.NumberFormat('pt-BR').format(value);
};

/**
 * FUNÇÃO CORRIGIDA PARA FORMATAÇÃO DE DATAS (compatibilidade com scripts automatizados)
 * @param {string|Date} dateString - Data para formatar
 * @returns {string} Data formatada (DD/MM/AAAA)
 */
export const formatDateFixed = (dateString) => {
  if (!dateString) return 'N/A';

  // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
  if (typeof dateString === 'string') {
    // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split('-');
      return `${day}/${month}/${year}`;
    }

    // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
    if (/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
      const [datePart] = dateString.split('T');
      const [year, month, day] = datePart.split('-');
      return `${day}/${month}/${year}`;
    }
  }

  // Fallback para Date objects (usar com cuidado devido a timezone)
  const dateObj = new Date(dateString);
  if (isNaN(dateObj.getTime())) return 'N/A';

  // CORREÇÃO: Usar UTC para evitar conversões de timezone
  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');

  return `${day}/${month}/${year}`;
};
