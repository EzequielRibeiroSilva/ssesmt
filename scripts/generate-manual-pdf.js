import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import { marked } from 'marked';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuração do marked para melhor renderização
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: true,
  headerPrefix: 'heading-'
});

// CSS personalizado para o PDF
const customCSS = `
<style>
  body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    line-height: 1.6;
    color: #333;
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
    background: white;
  }
  
  h1 {
    color: #1F4842;
    border-bottom: 3px solid #BCF49E;
    padding-bottom: 10px;
    margin-top: 30px;
    page-break-before: auto;
  }
  
  h2 {
    color: #1F4842;
    border-bottom: 2px solid #CEE9A0;
    padding-bottom: 8px;
    margin-top: 25px;
  }
  
  h3 {
    color: #2D5A52;
    margin-top: 20px;
  }
  
  h4 {
    color: #3D6A5C;
    margin-top: 15px;
  }
  
  .emoji {
    font-size: 1.2em;
  }
  
  code {
    background-color: #ECF5EA;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'Courier New', monospace;
    font-size: 0.9em;
  }
  
  pre {
    background-color: #ECF5EA;
    padding: 15px;
    border-radius: 8px;
    border-left: 4px solid #BCF49E;
    overflow-x: auto;
    margin: 15px 0;
  }
  
  pre code {
    background: none;
    padding: 0;
  }
  
  blockquote {
    border-left: 4px solid #BCF49E;
    margin: 15px 0;
    padding: 10px 20px;
    background-color: #ECF5EA;
    border-radius: 0 8px 8px 0;
  }
  
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 15px 0;
    background: white;
  }
  
  th, td {
    border: 1px solid #ddd;
    padding: 12px;
    text-align: left;
  }
  
  th {
    background-color: #1F4842;
    color: white;
    font-weight: bold;
  }
  
  tr:nth-child(even) {
    background-color: #ECF5EA;
  }
  
  ul, ol {
    margin: 15px 0;
    padding-left: 30px;
  }
  
  li {
    margin: 8px 0;
  }
  
  .checklist {
    list-style: none;
    padding-left: 0;
  }
  
  .checklist li {
    position: relative;
    padding-left: 25px;
    margin: 10px 0;
  }
  
  .checklist li:before {
    content: '☐';
    position: absolute;
    left: 0;
    color: #1F4842;
    font-weight: bold;
  }
  
  .highlight-box {
    background-color: #ECF5EA;
    border: 2px solid #BCF49E;
    border-radius: 8px;
    padding: 15px;
    margin: 20px 0;
  }
  
  .warning-box {
    background-color: #FFF3CD;
    border: 2px solid #FFC107;
    border-radius: 8px;
    padding: 15px;
    margin: 20px 0;
  }
  
  .success-box {
    background-color: #D4EDDA;
    border: 2px solid #28A745;
    border-radius: 8px;
    padding: 15px;
    margin: 20px 0;
  }
  
  .page-break {
    page-break-before: always;
  }
  
  .no-break {
    page-break-inside: avoid;
  }
  
  .header {
    text-align: center;
    margin-bottom: 30px;
    padding: 20px;
    background: linear-gradient(135deg, #1F4842 0%, #2D5A52 100%);
    color: white;
    border-radius: 10px;
  }
  
  .footer {
    text-align: center;
    margin-top: 30px;
    padding: 15px;
    border-top: 2px solid #BCF49E;
    color: #666;
    font-size: 0.9em;
  }
  
  .toc {
    background-color: #ECF5EA;
    padding: 20px;
    border-radius: 8px;
    margin: 20px 0;
  }
  
  .toc ul {
    list-style: none;
    padding-left: 0;
  }
  
  .toc li {
    margin: 8px 0;
    padding-left: 20px;
  }
  
  .toc a {
    text-decoration: none;
    color: #1F4842;
    font-weight: 500;
  }
  
  .toc a:hover {
    color: #2D5A52;
    text-decoration: underline;
  }
  
  @media print {
    body {
      margin: 0;
      padding: 15px;
    }
    
    .page-break {
      page-break-before: always;
    }
    
    .no-break {
      page-break-inside: avoid;
    }
    
    h1, h2, h3 {
      page-break-after: avoid;
    }
  }
</style>
`;

async function generatePDF() {
  try {
    console.log('📚 Gerando PDF do Manual de Treinamentos...');

    // Ler o arquivo Markdown
    const markdownPath = path.join(__dirname, '../docs/MANUAL_TREINAMENTOS.md');
    const markdownContent = fs.readFileSync(markdownPath, 'utf8');

    // Converter Markdown para HTML
    const htmlContent = marked(markdownContent);

    // Criar HTML completo com CSS
    const fullHTML = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Manual do Sistema de Treinamentos - SSESMT</title>
      ${customCSS}
    </head>
    <body>
      <div class="header">
        <h1>📚 Manual do Sistema de Treinamentos</h1>
        <h2>SSESMT - Sistema de Segurança e Saúde no Trabalho</h2>
        <p>Guia Completo para Usuários e Administradores</p>
        <p><strong>Versão 1.0 - ${new Date().toLocaleDateString('pt-BR')}</strong></p>
      </div>
      
      ${htmlContent}
      
      <div class="footer">
        <p><strong>SSESMT - Sistema de Segurança e Saúde no Trabalho</strong></p>
        <p>Manual gerado automaticamente em ${new Date().toLocaleString('pt-BR')}</p>
        <p>Para suporte técnico: suporte@ssesmt.com.br</p>
      </div>
    </body>
    </html>
    `;

    // Configurar Puppeteer
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    
    // Definir conteúdo HTML
    await page.setContent(fullHTML, {
      waitUntil: 'networkidle0'
    });

    // Configurações do PDF
    const pdfOptions = {
      format: 'A4',
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      },
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size: 10px; color: #666; width: 100%; text-align: center; margin-top: 10px;">
          Manual do Sistema de Treinamentos - SSESMT
        </div>
      `,
      footerTemplate: `
        <div style="font-size: 10px; color: #666; width: 100%; text-align: center; margin-bottom: 10px;">
          <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
          <span style="margin-left: 20px;">${new Date().toLocaleDateString('pt-BR')}</span>
        </div>
      `
    };

    // Gerar PDF
    const outputPath = path.join(__dirname, '../docs/MANUAL_TREINAMENTOS.pdf');
    await page.pdf({
      ...pdfOptions,
      path: outputPath
    });

    await browser.close();

    console.log('✅ PDF gerado com sucesso!');
    console.log(`📄 Arquivo salvo em: ${outputPath}`);
    
    // Verificar tamanho do arquivo
    const stats = fs.statSync(outputPath);
    const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`📊 Tamanho do arquivo: ${fileSizeInMB} MB`);

    return outputPath;

  } catch (error) {
    console.error('❌ Erro ao gerar PDF:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  generatePDF()
    .then((pdfPath) => {
      console.log('\n🎉 Manual em PDF criado com sucesso!');
      console.log(`\n📁 Localização: ${pdfPath}`);
      console.log('\n📋 O manual inclui:');
      console.log('   ✅ Guia completo de uso');
      console.log('   ✅ Exemplos práticos');
      console.log('   ✅ Casos de uso reais');
      console.log('   ✅ FAQ e troubleshooting');
      console.log('   ✅ Checklist de implementação');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Falha na geração do PDF:', error);
      process.exit(1);
    });
}

export default generatePDF;
