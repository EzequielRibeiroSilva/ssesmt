/**
 * Utilitários de Formatação de Documentos
 * 
 * Este módulo contém funções para formatar documentos brasileiros
 * como CNPJ, CPF, telefone, etc.
 */

/**
 * Formata um CNPJ para o padrão brasileiro: 00.000.000/0000-00
 * 
 * @param {string|number} cnpj - CNPJ sem formatação (apenas números)
 * @returns {string} CNPJ formatado ou string original se inválido
 * 
 * @example
 * formatCNPJ('01741852000196') // '01.741.852/0001-96'
 * formatCNPJ('1741852000196')  // '01.741.852/0001-96' (completa com zero à esquerda)
 * formatCNPJ('123')            // '123' (retorna original se inválido)
 * formatCNPJ(null)             // ''
 */
const formatCNPJ = (cnpj) => {
  // Retorna vazio se não houver valor
  if (!cnpj) return '';

  // Converte para string e remove todos os caracteres não numéricos
  const cleanCNPJ = cnpj.toString().replace(/\D/g, '');

  // Se tem exatamente 14 dígitos, formatar normalmente
  if (cleanCNPJ.length === 14) {
    return cleanCNPJ.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5'
    );
  }

  // Se tem 13 dígitos, adicionar zero à esquerda e formatar
  if (cleanCNPJ.length === 13) {
    const paddedCNPJ = cleanCNPJ.padStart(14, '0');
    return paddedCNPJ.replace(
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

  // Se tem menos de 13 dígitos, retornar sem formatação
  // (considerado inválido)
  return cnpj;
};

/**
 * Formata um CPF para o padrão brasileiro: 000.000.000-00
 * 
 * @param {string|number} cpf - CPF sem formatação (apenas números)
 * @returns {string} CPF formatado ou string original se inválido
 * 
 * @example
 * formatCPF('12345678901') // '123.456.789-01'
 * formatCPF('123')         // '123' (retorna original se inválido)
 * formatCPF(null)          // ''
 */
const formatCPF = (cpf) => {
  // Retorna vazio se não houver valor
  if (!cpf) return '';

  // Converte para string e remove todos os caracteres não numéricos
  const cleanCPF = cpf.toString().replace(/\D/g, '');

  // Se tem exatamente 11 dígitos, formatar normalmente
  if (cleanCPF.length === 11) {
    return cleanCPF.replace(
      /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
      '$1.$2.$3-$4'
    );
  }

  // Se tem 10 dígitos, adicionar zero à esquerda e formatar
  if (cleanCPF.length === 10) {
    const paddedCPF = cleanCPF.padStart(11, '0');
    return paddedCPF.replace(
      /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
      '$1.$2.$3-$4'
    );
  }

  // Se tem mais de 11 dígitos, pegar os últimos 11 dígitos
  if (cleanCPF.length > 11) {
    const last11Digits = cleanCPF.slice(-11);
    return last11Digits.replace(
      /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
      '$1.$2.$3-$4'
    );
  }

  // Se tem menos de 10 dígitos, retornar sem formatação
  // (considerado inválido)
  return cpf;
};

/**
 * Formata um telefone brasileiro
 * 
 * @param {string|number} phone - Telefone sem formatação
 * @returns {string} Telefone formatado
 * 
 * @example
 * formatPhone('11987654321')  // '(11) 98765-4321'
 * formatPhone('1133334444')   // '(11) 3333-4444'
 * formatPhone('123')          // '123' (retorna original se inválido)
 */
const formatPhone = (phone) => {
  // Retorna vazio se não houver valor
  if (!phone) return '';

  // Converte para string e remove todos os caracteres não numéricos
  const cleanPhone = phone.toString().replace(/\D/g, '');

  // Celular com 11 dígitos: (00) 00000-0000
  if (cleanPhone.length === 11) {
    return cleanPhone.replace(
      /^(\d{2})(\d{5})(\d{4})$/,
      '($1) $2-$3'
    );
  }

  // Telefone fixo com 10 dígitos: (00) 0000-0000
  if (cleanPhone.length === 10) {
    return cleanPhone.replace(
      /^(\d{2})(\d{4})(\d{4})$/,
      '($1) $2-$3'
    );
  }

  // Telefone com 9 dígitos (sem DDD): 00000-0000
  if (cleanPhone.length === 9) {
    return cleanPhone.replace(
      /^(\d{5})(\d{4})$/,
      '$1-$2'
    );
  }

  // Telefone com 8 dígitos (sem DDD): 0000-0000
  if (cleanPhone.length === 8) {
    return cleanPhone.replace(
      /^(\d{4})(\d{4})$/,
      '$1-$2'
    );
  }

  // Se não se encaixa em nenhum padrão, retornar original
  return phone;
};

/**
 * Formata um CEP brasileiro: 00000-000
 * 
 * @param {string|number} cep - CEP sem formatação
 * @returns {string} CEP formatado
 * 
 * @example
 * formatCEP('01310100') // '01310-100'
 * formatCEP('123')      // '123' (retorna original se inválido)
 */
const formatCEP = (cep) => {
  // Retorna vazio se não houver valor
  if (!cep) return '';

  // Converte para string e remove todos os caracteres não numéricos
  const cleanCEP = cep.toString().replace(/\D/g, '');

  // Se tem exatamente 8 dígitos, formatar
  if (cleanCEP.length === 8) {
    return cleanCEP.replace(
      /^(\d{5})(\d{3})$/,
      '$1-$2'
    );
  }

  // Se não tem 8 dígitos, retornar original
  return cep;
};

/**
 * Remove formatação de um documento (CNPJ, CPF, etc.)
 * Mantém apenas números
 * 
 * @param {string} value - Valor formatado
 * @returns {string} Valor sem formatação (apenas números)
 * 
 * @example
 * removeFormatting('01.741.852/0001-96') // '01741852000196'
 * removeFormatting('123.456.789-01')     // '12345678901'
 */
const removeFormatting = (value) => {
  if (!value) return '';
  return value.toString().replace(/\D/g, '');
};

/**
 * Valida se um CNPJ tem 14 dígitos (sem formatação)
 * 
 * @param {string|number} cnpj - CNPJ a validar
 * @returns {boolean} true se válido, false caso contrário
 */
const isValidCNPJLength = (cnpj) => {
  if (!cnpj) return false;
  const cleanCNPJ = cnpj.toString().replace(/\D/g, '');
  return cleanCNPJ.length === 14;
};

/**
 * Valida se um CPF tem 11 dígitos (sem formatação)
 * 
 * @param {string|number} cpf - CPF a validar
 * @returns {boolean} true se válido, false caso contrário
 */
const isValidCPFLength = (cpf) => {
  if (!cpf) return false;
  const cleanCPF = cpf.toString().replace(/\D/g, '');
  return cleanCPF.length === 11;
};

module.exports = {
  formatCNPJ,
  formatCPF,
  formatPhone,
  formatCEP,
  removeFormatting,
  isValidCNPJLength,
  isValidCPFLength
};

