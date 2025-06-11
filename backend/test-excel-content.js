const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function testExcelContent() {
  try {
    console.log('📊 Testando conteúdo do arquivo Excel...');
    
    // Encontrar o arquivo Excel mais recente
    const tempDir = path.join(__dirname, 'temp');
    const files = fs.readdirSync(tempDir).filter(f => f.endsWith('.xlsx'));
    
    if (files.length === 0) {
      console.log('❌ Nenhum arquivo Excel encontrado');
      return;
    }
    
    const latestFile = files.sort().pop();
    const filePath = path.join(tempDir, latestFile);
    
    console.log(`📄 Analisando arquivo: ${latestFile}`);
    
    // Carregar workbook
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    
    console.log(`📊 Número de abas: ${workbook.worksheets.length}`);
    
    // Analisar cada aba
    workbook.worksheets.forEach((worksheet, index) => {
      console.log(`\n📋 Aba ${index + 1}: "${worksheet.name}"`);
      console.log(`   Linhas: ${worksheet.rowCount}`);
      console.log(`   Colunas: ${worksheet.columnCount}`);
      
      // Mostrar algumas células com dados
      let dataFound = false;
      for (let row = 1; row <= Math.min(10, worksheet.rowCount); row++) {
        const rowData = [];
        for (let col = 1; col <= Math.min(5, worksheet.columnCount); col++) {
          const cell = worksheet.getCell(row, col);
          if (cell.value) {
            rowData.push(cell.value);
            dataFound = true;
          }
        }
        if (rowData.length > 0) {
          console.log(`   Linha ${row}:`, rowData.join(' | '));
        }
      }
      
      if (!dataFound) {
        console.log('   ⚠️ Nenhum dado encontrado nesta aba');
      }
    });
    
    console.log('\n✅ Análise concluída!');
    
  } catch (error) {
    console.error('❌ Erro ao analisar Excel:', error);
  }
}

testExcelContent();
