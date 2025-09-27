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

  // Se já está no formato ISO (YYYY-MM-DD), converter para brasileiro
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }

  // Tentar converter como Date object
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return date;

  return dateObj.toLocaleDateString('pt-BR');
};

/**
 * Formatar data e hora para exibição brasileira
 * @param {string|Date} datetime - Data/hora para formatar
 * @returns {string} Data/hora formatada (DD/MM/AAAA HH:MM)
 */
export const formatDateTime = (datetime) => {
  if (!datetime) return '';

  // Se é uma string DATEONLY (YYYY-MM-DD), adicionar horário padrão
  if (typeof datetime === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(datetime)) {
    const [year, month, day] = datetime.split('-');
    return `${day}/${month}/${year} 00:00`;
  }

  const dateObj = new Date(datetime);
  if (isNaN(dateObj.getTime())) return datetime;

  return dateObj.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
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
