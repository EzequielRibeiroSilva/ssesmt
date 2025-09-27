/**
 * Utilitário para parsing de arquivos XLSX
 */

const ExcelJS = require('exceljs');

/**
 * Faz o parse de um buffer XLSX
 */
const parse = async (buffer) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    // Usar a primeira planilha
    const worksheet = workbook.worksheets[0];
    
    if (!worksheet) {
      throw new Error('Nenhuma planilha encontrada no arquivo');
    }

    const data = [];
    const headers = [];
    
    // Ler cabeçalho (primeira linha)
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      const headerValue = cell.value ? String(cell.value).trim().toLowerCase() : '';
      headers[colNumber] = headerValue;
    });

    // Verificar se há cabeçalhos
    if (headers.filter(h => h).length === 0) {
      throw new Error('Nenhum cabeçalho encontrado na primeira linha');
    }

    // Ler dados (a partir da segunda linha)
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Pular cabeçalho
      
      const rowData = {};
      let hasData = false;
      
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber];
        if (header) {
          const cellValue = formatCellValue(cell);
          rowData[header] = cellValue;
          if (cellValue && cellValue.trim() !== '') {
            hasData = true;
          }
        }
      });
      
      // Só adicionar se a linha tem dados
      if (hasData) {
        data.push(rowData);
      }
    });

    return data;
  } catch (error) {
    throw new Error(`Erro no parsing do XLSX: ${error.message}`);
  }
};

/**
 * Formata valor da célula
 */
const formatCellValue = (cell) => {
  try {
    if (!cell.value) return '';
    
    // Tratar diferentes tipos de dados
    switch (cell.type) {
      case ExcelJS.ValueType.Number:
        return String(cell.value);
        
      case ExcelJS.ValueType.String:
        return String(cell.value).trim();
        
      case ExcelJS.ValueType.Date:
        // CORREÇÃO CRÍTICA: Usar métodos UTC para evitar problemas de timezone
        const date = new Date(cell.value);
        if (isNaN(date.getTime())) {
          console.log('❌ [XLSX PARSER] Data inválida:', cell.value);
          return String(cell.value);
        }

        // CORREÇÃO: Usar métodos UTC para preservar a data original do Excel
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const day = String(date.getUTCDate()).padStart(2, '0');
        const result = `${year}-${month}-${day}`;

        return result;
        
      case ExcelJS.ValueType.Boolean:
        return String(cell.value);
        
      case ExcelJS.ValueType.Formula:
        // Usar resultado da fórmula se disponível
        return cell.result ? String(cell.result) : '';
        
      case ExcelJS.ValueType.RichText:
        // Extrair texto simples
        if (Array.isArray(cell.value)) {
          return cell.value.map(part => part.text || '').join('');
        }
        return String(cell.value);
        
      default:
        return String(cell.value).trim();
    }
  } catch (error) {
    // Log removido por segurança
    return String(cell.value || '').trim();
  }
};

/**
 * Valida estrutura do XLSX
 */
const validateXlsxStructure = async (buffer) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    const worksheetCount = workbook.worksheets.length;
    if (worksheetCount === 0) {
      throw new Error('Nenhuma planilha encontrada');
    }

    const worksheet = workbook.worksheets[0];
    const rowCount = worksheet.rowCount;
    const columnCount = worksheet.columnCount;
    
    if (rowCount < 2) {
      throw new Error('Planilha deve ter pelo menos cabeçalho e uma linha de dados');
    }

    // Verificar cabeçalho
    const headerRow = worksheet.getRow(1);
    const headers = [];
    headerRow.eachCell((cell, colNumber) => {
      if (cell.value) {
        headers.push(String(cell.value).trim());
      }
    });

    if (headers.length === 0) {
      throw new Error('Nenhum cabeçalho encontrado na primeira linha');
    }

    return {
      isValid: true,
      worksheetCount,
      rowCount,
      columnCount,
      headers,
      dataRows: rowCount - 1,
      worksheetName: worksheet.name
    };
  } catch (error) {
    return {
      isValid: false,
      error: error.message
    };
  }
};

/**
 * Extrai metadados do arquivo XLSX
 */
const extractMetadata = async (buffer) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    const metadata = {
      creator: workbook.creator,
      lastModifiedBy: workbook.lastModifiedBy,
      created: workbook.created,
      modified: workbook.modified,
      worksheets: []
    };

    workbook.eachSheet((worksheet) => {
      metadata.worksheets.push({
        name: worksheet.name,
        rowCount: worksheet.rowCount,
        columnCount: worksheet.columnCount,
        state: worksheet.state
      });
    });

    return metadata;
  } catch (error) {
    throw new Error(`Erro ao extrair metadados: ${error.message}`);
  }
};

/**
 * Converte dados para XLSX
 */
const stringify = async (data, options = {}) => {
  try {
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Dados devem ser um array não vazio');
    }

    const {
      worksheetName = 'Dados',
      includeHeader = true,
      autoWidth = true
    } = options;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(worksheetName);

    // Definir colunas
    const headers = Object.keys(data[0]);
    worksheet.columns = headers.map(header => ({
      header: includeHeader ? header : undefined,
      key: header,
      width: autoWidth ? 15 : undefined
    }));

    // Adicionar dados
    data.forEach(row => {
      worksheet.addRow(row);
    });

    // Estilizar cabeçalho se incluído
    if (includeHeader) {
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };
    }

    // Gerar buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  } catch (error) {
    throw new Error(`Erro na conversão para XLSX: ${error.message}`);
  }
};

/**
 * Valida dados do XLSX
 */
const validateXlsxData = (data) => {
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

    // Verificar consistência das colunas
    const firstRowKeys = Object.keys(data[0]).sort();
    
    for (let i = 1; i < data.length; i++) {
      const currentRowKeys = Object.keys(data[i]).sort();
      
      if (JSON.stringify(firstRowKeys) !== JSON.stringify(currentRowKeys)) {
        warnings.push(`Linha ${i + 2}: Estrutura de colunas diferente`);
      }
    }

    // Verificar linhas vazias
    const emptyLines = [];
    data.forEach((row, index) => {
      const values = Object.values(row);
      const hasContent = values.some(value => value && String(value).trim() !== '');
      if (!hasContent) {
        emptyLines.push(index + 2);
        warnings.push(`Linha ${index + 2}: Linha vazia`);
      }
    });

    // Verificar tipos de dados inconsistentes
    const columnTypes = {};
    data.forEach((row, rowIndex) => {
      Object.entries(row).forEach(([key, value]) => {
        if (value && String(value).trim() !== '') {
          const type = typeof value;
          if (!columnTypes[key]) {
            columnTypes[key] = new Set();
          }
          columnTypes[key].add(type);
        }
      });
    });

    // Avisar sobre colunas com tipos mistos
    Object.entries(columnTypes).forEach(([column, types]) => {
      if (types.size > 1) {
        warnings.push(`Coluna '${column}': Tipos de dados mistos (${Array.from(types).join(', ')})`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      stats: {
        totalRows: data.length,
        emptyRows: emptyLines.length,
        validRows: data.length - emptyLines.length,
        columns: firstRowKeys,
        columnTypes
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

/**
 * Detecta formato de data em células
 */
const detectDateFormat = (worksheet) => {
  const dateFormats = [];
  
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Pular cabeçalho
    
    row.eachCell((cell) => {
      if (cell.type === ExcelJS.ValueType.Date && cell.numFmt) {
        dateFormats.push(cell.numFmt);
      }
    });
  });
  
  // Retornar formato mais comum
  const formatCounts = {};
  dateFormats.forEach(format => {
    formatCounts[format] = (formatCounts[format] || 0) + 1;
  });
  
  return Object.keys(formatCounts).reduce((a, b) => 
    formatCounts[a] > formatCounts[b] ? a : b, 'dd/mm/yyyy'
  );
};

module.exports = {
  parse,
  stringify,
  validateXlsxStructure,
  validateXlsxData,
  extractMetadata,
  detectDateFormat
};
