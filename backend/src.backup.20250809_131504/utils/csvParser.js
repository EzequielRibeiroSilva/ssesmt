/**
 * Utilitário para parsing de arquivos CSV
 */

const csv = require('csv-parser');
const { Readable } = require('stream');

/**
 * Faz o parse de um buffer CSV
 */
const parse = async (buffer) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    
    try {
      // Converter buffer para string e depois para stream
      const csvString = buffer.toString('utf-8');
      
      // Remover BOM se presente
      const cleanCsvString = csvString.replace(/^\uFEFF/, '');
      
      const stream = Readable.from([cleanCsvString]);
      
      stream
        .pipe(csv({
          separator: ',',
          skipEmptyLines: true,
          skipLinesWithError: false,
          headers: true,
          strict: false,
          mapHeaders: ({ header }) => header.trim().toLowerCase()
        }))
        .on('data', (data) => {
          // Limpar dados
          const cleanData = {};
          for (const [key, value] of Object.entries(data)) {
            // Remover espaços em branco das chaves e valores
            const cleanKey = key.trim().toLowerCase();
            const cleanValue = value ? value.trim() : '';
            cleanData[cleanKey] = cleanValue;
          }
          results.push(cleanData);
        })
        .on('error', (error) => {
          errors.push(error);
        })
        .on('end', () => {
          if (errors.length > 0) {
            reject(new Error(`Erros no parsing do CSV: ${errors.map(e => e.message).join(', ')}`));
          } else {
            resolve(results);
          }
        });
    } catch (error) {
      reject(new Error(`Erro no parsing do CSV: ${error.message}`));
    }
  });
};

/**
 * Valida estrutura básica do CSV
 */
const validateCsvStructure = (csvString) => {
  try {
    const lines = csvString.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      throw new Error('CSV deve ter pelo menos cabeçalho e uma linha de dados');
    }

    // Verificar se todas as linhas têm o mesmo número de colunas
    const headerColumns = lines[0].split(',').length;
    
    for (let i = 1; i < lines.length; i++) {
      const lineColumns = lines[i].split(',').length;
      if (lineColumns !== headerColumns) {
        console.warn(`Linha ${i + 1} tem ${lineColumns} colunas, esperado ${headerColumns}`);
      }
    }

    return {
      isValid: true,
      totalLines: lines.length,
      headerColumns,
      dataLines: lines.length - 1
    };
  } catch (error) {
    return {
      isValid: false,
      error: error.message
    };
  }
};

/**
 * Detecta delimitador do CSV
 */
const detectDelimiter = (csvString) => {
  const delimiters = [',', ';', '\t', '|'];
  const sample = csvString.split('\n')[0]; // Primeira linha
  
  let bestDelimiter = ',';
  let maxCount = 0;
  
  for (const delimiter of delimiters) {
    const count = (sample.match(new RegExp(`\\${delimiter}`, 'g')) || []).length;
    if (count > maxCount) {
      maxCount = count;
      bestDelimiter = delimiter;
    }
  }
  
  return bestDelimiter;
};

/**
 * Converte dados para CSV
 */
const stringify = (data, options = {}) => {
  try {
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Dados devem ser um array não vazio');
    }

    const {
      delimiter = ',',
      quote = '"',
      escape = '"',
      header = true
    } = options;

    const lines = [];
    
    // Adicionar cabeçalho se solicitado
    if (header) {
      const headers = Object.keys(data[0]);
      lines.push(headers.map(h => escapeField(h, delimiter, quote, escape)).join(delimiter));
    }

    // Adicionar dados
    for (const row of data) {
      const values = Object.values(row);
      const escapedValues = values.map(v => escapeField(String(v || ''), delimiter, quote, escape));
      lines.push(escapedValues.join(delimiter));
    }

    return lines.join('\n');
  } catch (error) {
    throw new Error(`Erro na conversão para CSV: ${error.message}`);
  }
};

/**
 * Escapa campo para CSV
 */
const escapeField = (field, delimiter, quote, escape) => {
  if (!field) return '';
  
  const fieldStr = String(field);
  
  // Se o campo contém delimitador, quebra de linha ou aspas, deve ser escapado
  if (fieldStr.includes(delimiter) || 
      fieldStr.includes('\n') || 
      fieldStr.includes('\r') || 
      fieldStr.includes(quote)) {
    
    // Escapar aspas internas
    const escapedField = fieldStr.replace(new RegExp(quote, 'g'), escape + quote);
    return quote + escapedField + quote;
  }
  
  return fieldStr;
};

/**
 * Normaliza encoding do CSV
 */
const normalizeEncoding = (buffer) => {
  try {
    // Tentar UTF-8 primeiro
    let text = buffer.toString('utf-8');
    
    // Se contém caracteres de substituição, tentar outras codificações
    if (text.includes('\uFFFD')) {
      // Tentar Latin1
      text = buffer.toString('latin1');
      
      // Converter para UTF-8
      text = Buffer.from(text, 'latin1').toString('utf-8');
    }
    
    // Remover BOM se presente
    text = text.replace(/^\uFEFF/, '');
    
    return text;
  } catch (error) {
    throw new Error(`Erro na normalização do encoding: ${error.message}`);
  }
};

/**
 * Valida dados do CSV
 */
const validateCsvData = (data) => {
  const errors = [];
  const warnings = [];
  
  try {
    if (!Array.isArray(data)) {
      errors.push('Dados devem ser um array');
      return { isValid: false, errors, warnings };
    }

    if (data.length === 0) {
      errors.push('Nenhum dado encontrado no arquivo');
      return { isValid: false, errors, warnings };
    }

    // Verificar se todas as linhas têm as mesmas chaves
    const firstRowKeys = Object.keys(data[0]).sort();
    
    for (let i = 1; i < data.length; i++) {
      const currentRowKeys = Object.keys(data[i]).sort();
      
      if (JSON.stringify(firstRowKeys) !== JSON.stringify(currentRowKeys)) {
        warnings.push(`Linha ${i + 2}: Estrutura de colunas diferente do cabeçalho`);
      }
    }

    // Verificar linhas vazias
    const emptyLines = data.filter((row, index) => {
      const values = Object.values(row);
      const hasContent = values.some(value => value && value.trim() !== '');
      if (!hasContent) {
        warnings.push(`Linha ${index + 2}: Linha vazia ou sem conteúdo`);
        return true;
      }
      return false;
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      stats: {
        totalRows: data.length,
        emptyRows: emptyLines.length,
        validRows: data.length - emptyLines.length,
        columns: firstRowKeys
      }
    };
  } catch (error) {
    return {
      isValid: false,
      errors: [`Erro na validação: ${error.message}`],
      warnings
    };
  }
};

module.exports = {
  parse,
  stringify,
  validateCsvStructure,
  validateCsvData,
  detectDelimiter,
  normalizeEncoding
};
