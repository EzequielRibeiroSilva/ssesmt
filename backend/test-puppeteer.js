const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

async function testPuppeteer() {
  let browser = null;
  let page = null;
  
  try {
    console.log('🧪 Testando Puppeteer...');
    
    // Inicializar browser
    console.log('🚀 Inicializando browser...');
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ],
      timeout: 30000
    });
    console.log('✅ Browser inicializado');
    
    // Criar página
    page = await browser.newPage();
    console.log('✅ Página criada');
    
    // Configurar viewport
    await page.setViewport({
      width: 794,
      height: 1123,
      deviceScaleFactor: 1
    });
    console.log('✅ Viewport configurado');
    
    // HTML simples para teste
    const testHTML = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Teste PDF</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            background: white;
          }
          .container {
            max-width: 800px;
            margin: 0 auto;
          }
          h1 {
            color: #333;
            text-align: center;
          }
          .info {
            background: #f0f0f0;
            padding: 20px;
            border-radius: 5px;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🧪 Teste de Geração de PDF</h1>
          <div class="info">
            <p><strong>Data:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
            <p><strong>Hora:</strong> ${new Date().toLocaleTimeString('pt-BR')}</p>
            <p><strong>Status:</strong> Puppeteer funcionando corretamente!</p>
          </div>
          <p>Este é um teste simples para verificar se o Puppeteer consegue gerar PDFs corretamente.</p>
        </div>
      </body>
      </html>
    `;
    
    // Carregar HTML
    console.log('📝 Carregando HTML...');
    await page.setContent(testHTML, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    console.log('✅ HTML carregado');
    
    // Aguardar renderização
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Gerar PDF
    console.log('📄 Gerando PDF...');
    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      },
      printBackground: true,
      displayHeaderFooter: false,
      preferCSSPageSize: true
    });
    
    console.log('✅ PDF gerado, tamanho:', pdfBuffer.length, 'bytes');
    
    // Salvar PDF para teste
    const outputPath = path.join(__dirname, 'teste-puppeteer.pdf');
    await fs.writeFile(outputPath, pdfBuffer);
    console.log('💾 PDF salvo em:', outputPath);
    
    // Verificar se o arquivo foi criado corretamente
    const stats = await fs.stat(outputPath);
    console.log('📊 Tamanho do arquivo:', stats.size, 'bytes');
    
    if (stats.size > 1000) {
      console.log('✅ PDF gerado com sucesso!');
      return true;
    } else {
      console.log('❌ PDF muito pequeno, pode estar corrompido');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
    console.error('Stack trace:', error.stack);
    return false;
  } finally {
    // Limpar recursos
    if (page) {
      try {
        await page.close();
        console.log('📄 Página fechada');
      } catch (e) {
        console.error('⚠️ Erro ao fechar página:', e);
      }
    }
    
    if (browser) {
      try {
        await browser.close();
        console.log('🔒 Browser fechado');
      } catch (e) {
        console.error('⚠️ Erro ao fechar browser:', e);
      }
    }
  }
}

// Executar teste
if (require.main === module) {
  testPuppeteer()
    .then((success) => {
      if (success) {
        console.log('\n🎉 Teste concluído com sucesso!');
        process.exit(0);
      } else {
        console.log('\n❌ Teste falhou!');
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('\n💥 Erro fatal:', error);
      process.exit(1);
    });
}

module.exports = testPuppeteer;
