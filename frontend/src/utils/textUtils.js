/**
 * Utilitários para manipulação de texto
 */

/**
 * Limita uma descrição às primeiras N palavras
 * @param {string} description - Descrição original
 * @param {number} maxWords - Número máximo de palavras (padrão: 5)
 * @returns {string} - Descrição limitada
 */
export const limitDescription = (description, maxWords = 5) => {
  if (!description || typeof description !== 'string') {
    return '';
  }

  const words = description.trim().split(/\s+/);
  
  if (words.length <= maxWords) {
    return description;
  }

  return words.slice(0, maxWords).join(' ');
};

/**
 * Trunca texto com reticências se exceder o limite
 * @param {string} text - Texto original
 * @param {number} maxLength - Comprimento máximo
 * @returns {string} - Texto truncado
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || typeof text !== 'string') {
    return '';
  }

  if (text.length <= maxLength) {
    return text;
  }

  return text.substring(0, maxLength).trim() + '...';
};
