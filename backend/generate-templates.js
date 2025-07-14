/**
 * Script para gerar templates de importação sem o campo endereco
 */

const ExcelJS = require('exceljs');
const path = require('path');

async function generateTemplates() {
  console.log('🔧 Gerando templates de importação sem campo endereco...');

  // Definir estrutura das colunas (SEM endereco)
  const columns = [
    { key: 'nome', header: 'nome', width: 25 },
    { key: 'matricula', header: 'matricula', width: 15 },
    { key: 'cpf', header: 'cpf', width: 18 },
    { key: 'email', header: 'email', width: 30 },
    { key: 'telefone', header: 'telefone', width: 18 },
    { key: 'setor', header: 'setor', width: 20 },
    { key: 'funcao', header: 'funcao', width: 25 },
    { key: 'admissao', header: 'admissao', width: 15 },
    { key: 'status', header: 'status', width: 12 },
    { key: 'isPcd', header: 'isPcd', width: 10 }
  ];

  // Dados de exemplo (SEM endereco)
  const exampleData = [
    {
      nome: 'João Silva Santos',
      matricula: 'EMP001',
      cpf: '123.456.789-00',
      email: 'joao.silva@empresa.com',
      telefone: '(11) 99999-1234',
      setor: 'Produção',
      funcao: 'Operador de Máquinas',
      admissao: '2025-01-15',
      status: 'ativo',
      isPcd: 'false'
    },
    {
      nome: 'Maria Oliveira Costa',
      matricula: 'EMP002',
      cpf: '987.654.321-00',
      email: 'maria.oliveira@empresa.com',
      telefone: '(11) 99999-5678',
      setor: 'Administrativo',
      funcao: 'Assistente Administrativo',
      admissao: '2025-01-16',
      status: 'ativo',
      isPcd: 'false'
    },
    {
      nome: 'Carlos Eduardo Lima',
      matricula: 'EMP003',
      cpf: '456.789.123-00',
      email: 'carlos.lima@empresa.com',
      telefone: '(11) 99999-9012',
      setor: 'Manutenção',
      funcao: 'Técnico em Eletrônica',
      admissao: '2025-01-17',
      status: 'ativo',
      isPcd: 'true'
    },
    {
      nome: 'Ana Paula Ferreira',
      matricula: 'EMP004',
      cpf: '321.654.987-00',
      email: 'ana.ferreira@empresa.com',
      telefone: '(11) 99999-3456',
      setor: 'Qualidade',
      funcao: 'Analista de Qualidade',
      admissao: '2025-01-18',
      status: 'ativo',
      isPcd: 'false'
    },
    {
      nome: 'Roberto Santos Almeida',
      matricula: 'EMP005',
      cpf: '789.123.456-00',
      email: 'roberto.almeida@empresa.com',
      telefone: '(11) 99999-7890',
      setor: 'Segurança',
      funcao: 'Técnico de Segurança',
      admissao: '2025-01-19',
      status: 'ativo',
      isPcd: 'false'
    }
  ];

  try {
    // 1. Template com exemplos
    console.log('📊 Criando template com exemplos...');
    const workbookWithExamples = new ExcelJS.Workbook();
    const worksheetWithExamples = workbookWithExamples.addWorksheet('Colaboradores');
    
    worksheetWithExamples.columns = columns;
    
    // Adicionar dados de exemplo
    exampleData.forEach(row => {
      worksheetWithExamples.addRow(row);
    });
    
    // Estilizar cabeçalho
    const headerRow = worksheetWithExamples.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    
    // Adicionar bordas
    worksheetWithExamples.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
    });

    // Adicionar validações para status
    const statusValidation = {
      type: 'list',
      allowBlank: false,
      formulae: ['"ativo,afastado,desligado"']
    };
    
    // Adicionar validações para isPcd
    const isPcdValidation = {
      type: 'list',
      allowBlank: false,
      formulae: ['"true,false"']
    };

    // Aplicar validações nas colunas
    for (let i = 2; i <= 1000; i++) { // Aplicar para 1000 linhas
      worksheetWithExamples.getCell(`I${i}`).dataValidation = statusValidation; // Coluna status
      worksheetWithExamples.getCell(`J${i}`).dataValidation = isPcdValidation; // Coluna isPcd
    }

    // Salvar template com exemplos
    const templateWithExamplesPath = path.join(__dirname, '../templates/template_importacao_colaboradores.xlsx');
    await workbookWithExamples.xlsx.writeFile(templateWithExamplesPath);
    console.log('✅ Template com exemplos criado:', templateWithExamplesPath);

    // 2. Template vazio
    console.log('📄 Criando template vazio...');
    const workbookEmpty = new ExcelJS.Workbook();
    const worksheetEmpty = workbookEmpty.addWorksheet('Colaboradores');
    
    worksheetEmpty.columns = columns;
    
    // Estilizar cabeçalho
    const headerRowEmpty = worksheetEmpty.getRow(1);
    headerRowEmpty.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRowEmpty.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    
    // Adicionar bordas no cabeçalho
    headerRowEmpty.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // Aplicar validações nas colunas
    for (let i = 2; i <= 1000; i++) { // Aplicar para 1000 linhas
      worksheetEmpty.getCell(`I${i}`).dataValidation = statusValidation; // Coluna status
      worksheetEmpty.getCell(`J${i}`).dataValidation = isPcdValidation; // Coluna isPcd
    }

    // Salvar template vazio
    const templateEmptyPath = path.join(__dirname, '../templates/template_importacao_colaboradores_vazio.xlsx');
    await workbookEmpty.xlsx.writeFile(templateEmptyPath);
    console.log('✅ Template vazio criado:', templateEmptyPath);

    console.log('🎉 Templates gerados com sucesso!');
    console.log('📋 Estrutura das colunas (SEM endereco):');
    columns.forEach((col, index) => {
      console.log(`   ${index + 1}. ${col.header}`);
    });

  } catch (error) {
    console.error('❌ Erro ao gerar templates:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  generateTemplates();
}

module.exports = { generateTemplates };
