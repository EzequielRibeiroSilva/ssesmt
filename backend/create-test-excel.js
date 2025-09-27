/**
 * Script para criar arquivo Excel de teste para importação em massa
 */

const ExcelJS = require('exceljs');
const path = require('path');

async function createTestExcel() {
  console.log('📊 Criando arquivo Excel para teste de importação em massa...');
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Colaboradores');

  // Definir cabeçalhos
  worksheet.columns = [
    { header: 'nome', key: 'nome', width: 25 },
    { header: 'matricula', key: 'matricula', width: 15 },
    { header: 'cpf', key: 'cpf', width: 20 },
    { header: 'telefone', key: 'telefone', width: 20 },
    { header: 'setor', key: 'setor', width: 15 },
    { header: 'funcao', key: 'funcao', width: 15 },
    { header: 'admissao', key: 'admissao', width: 15 },
    { header: 'status', key: 'status', width: 10 },
    { header: 'pcd', key: 'pcd', width: 10 }
  ];

  // DADOS EXATOS FORNECIDOS PELO USUÁRIO - AUDITORIA
  const colaboradores = [
    {
      nome: 'Lucimeria',
      matricula: '43254',
      cpf: '893.309.940-91',
      telefone: '85991913656',
      setor: 'setor 2',
      funcao: 'função 2',
      admissao: '11/09/2025', // DEVE SALVAR COMO 11/09/2025
      status: 'ativo',
      pcd: 'FALSE'
    },
    {
      nome: 'Cleofas',
      matricula: '64565',
      cpf: '808.853.660-00',
      telefone: '85991913656',
      setor: 'setor 2',
      funcao: 'função 2',
      admissao: '11/09/2025', // DEVE SALVAR COMO 11/09/2025
      status: 'ativo',
      pcd: 'FALSE'
    }
  ];

  // Adicionar dados
  colaboradores.forEach(colaborador => {
    worksheet.addRow(colaborador);
  });

  // Salvar arquivo
  const fileName = 'teste-importacao-massa.xlsx';
  const filePath = path.join(__dirname, fileName);
  
  await workbook.xlsx.writeFile(filePath);
  
  console.log(`✅ Arquivo criado: ${filePath}`);
  console.log('📋 Colaboradores no arquivo:');
  colaboradores.forEach((col, index) => {
    console.log(`   ${index + 1}. ${col.nome} - Admissão: ${col.admissao}`);
  });
  
  return filePath;
}

// Executar se chamado diretamente
if (require.main === module) {
  createTestExcel()
    .then(filePath => {
      console.log(`\n🎯 Arquivo pronto para teste: ${filePath}`);
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Erro ao criar arquivo:', error);
      process.exit(1);
    });
}

module.exports = { createTestExcel };
