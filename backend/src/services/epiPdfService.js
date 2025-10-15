const puppeteer = require('puppeteer');
const path = require('path');

// Função para formatar CNPJ
const formatCNPJ = (cnpj) => {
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
const fs = require('fs').promises;

class EPIPdfService {
  constructor() {
    this.browser = null;
  }

  async init() {
    try {
      console.log('🚀 Inicializando Puppeteer...');

      this.browser = await puppeteer.launch({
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

      console.log('✅ Puppeteer inicializado com sucesso');

      // Testar se o browser está funcionando
      const testPage = await this.browser.newPage();
      await testPage.setContent('<html><body><h1>Test</h1></body></html>');
      await testPage.close();
      console.log('✅ Teste do browser bem-sucedido');

    } catch (error) {
      console.error('❌ Erro ao inicializar Puppeteer:', error);
      console.error('Stack trace:', error.stack);
      throw error;
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Gera o HTML da ficha de EPI preservando 100% do layout original
   * IMPORTANTE: Este HTML deve ser IDÊNTICO ao componente EPIFormTemplate.jsx
   * @param {Object} formData - Dados do formulário
   * @param {Object} signatureDeclaration - Informações para declaração de integridade (opcional)
   */
  generateEPIFormHTML(formData, signatureDeclaration = null) {
    const { employee, unit, company, deliveries, fichaConfirmation } = formData;

    // Pré-processar dados para garantir formatação correta
    const cnpjValue = unit?.cnpj || company?.cnpj;
    const formattedCNPJ = formatCNPJ(cnpjValue) || 'Não informado';
    
    // CSS idêntico ao frontend
    const css = `
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: Arial, sans-serif;
          background-color: white;
          margin: 0;
          padding: 0;
        }
        
        .a4-container {
          width: 210mm;
          min-height: 297mm;
          padding: 2rem;
          margin: 0 auto;
          background-color: white;
          box-shadow: none;
          page-break-inside: avoid;
          font-family: Arial, sans-serif;
          max-width: none;
        }
        
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-semibold { font-weight: 600; }
        .font-medium { font-weight: 500; }
        
        .text-xl { font-size: 1.25rem; }
        .text-lg { font-size: 1.125rem; }
        .text-base { font-size: 1rem; }
        .text-sm { font-size: 0.875rem; }
        .text-xs { font-size: 0.75rem; }
        
        .mb-2 { margin-bottom: 0.5rem; }
        .mb-4 { margin-bottom: 1rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mb-8 { margin-bottom: 2rem; }
        .mt-4 { margin-top: 1rem; }
        .mt-6 { margin-top: 1.5rem; }
        .mt-8 { margin-top: 2rem; }
        
        .p-2 { padding: 0.5rem; }
        .p-4 { padding: 1rem; }
        .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
        .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
        .px-4 { padding-left: 1rem; padding-right: 1rem; }
        
        .border { border: 1px solid #e5e7eb; }
        .border-b { border-bottom: 1px solid #e5e7eb; }
        .border-gray-200 { border-color: #e5e7eb; }
        .border-gray-300 { border-color: #d1d5db; }
        
        .bg-white { background-color: white; }
        .bg-gray-50 { background-color: #f9fafb; }
        .bg-gray-100 { background-color: #f3f4f6; }
        .bg-orange-50 { background-color: #fff7ed; }
        .bg-green-50 { background-color: #f0fdf4; }
        .bg-green-500 { background-color: #22c55e; }
        .bg-yellow-500 { background-color: #eab308; }

        .text-gray-600 { color: #4b5563; }
        .text-gray-700 { color: #374151; }
        .text-gray-800 { color: #1f2937; }
        .text-gray-500 { color: #6b7280; }
        .text-orange-600 { color: #ea580c; }
        .text-green-600 { color: #16a34a; }
        .text-green-700 { color: #15803d; }
        .text-yellow-700 { color: #a16207; }
        
        .rounded-lg { border-radius: 0.5rem; }
        .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        
        .grid { display: grid; }
        .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .gap-4 { gap: 1rem; }
        .gap-6 { gap: 1.5rem; }
        
        .space-y-3 > * + * { margin-top: 0.75rem; }
        .space-y-4 > * + * { margin-top: 1rem; }
        .space-y-6 > * + * { margin-top: 1.5rem; }
        
        .w-full { width: 100%; }
        .h-16 { height: 4rem; }
        .w-3 { width: 0.75rem; }
        .h-3 { height: 0.75rem; }

        .flex { display: flex; }
        .items-center { align-items: center; }
        .space-x-2 > * + * { margin-left: 0.5rem; }

        .rounded-full { border-radius: 9999px; }
        
        .uppercase { text-transform: uppercase; }
        .capitalize { text-transform: capitalize; }
        
        .font-mono { font-family: ui-monospace, SFMono-Regular, "SF Mono", monospace; }
        
        @page {
          size: A4;
          margin: 0;
        }
        
        @media print {
          .a4-container {
            width: 210mm !important;
            min-height: 297mm !important;
            padding: 20mm !important;
            margin: 0 !important;
            box-shadow: none !important;
            page-break-inside: avoid;
          }
        }
      </style>
    `;

    // HTML idêntico ao frontend
    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Ficha de EPI - ${employee.name}</title>
        ${css}
      </head>
      <body>
        <div class="a4-container">
          <!-- CABEÇALHO PRINCIPAL -->
          <div class="text-center mb-6">
            <h1 class="text-xl font-bold mb-2">
              FICHA DE ENTREGA DE E.P.I. - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL 
            </h1>
            <p class="text-base text-gray-600">
              SETOR SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.
            </p>
          </div>

          <!-- INFORMAÇÕES DA EMPRESA -->
          <div class="mb-6">
            <div class="border border-gray-300 p-4 rounded-lg bg-gray-50">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-sm font-semibold text-gray-700">EMPRESA:</p>
                  <p class="text-base font-bold">${company.name || 'Não informado'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">CNPJ:</p>
                  <p class="text-base font-mono">${formattedCNPJ}</p>
                </div>
              </div>
              
              <div class="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <p class="text-sm font-semibold text-gray-700">UNIDADE:</p>
                  <p class="text-base">${unit.name || 'Unidade Principal'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">ENDEREÇO:</p>
                  <p class="text-base">${unit.address || company.address || 'Não informado'}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- INFORMAÇÕES DO COLABORADOR -->
          <div class="mb-6">
            <div class="border border-gray-300 p-4 rounded-lg">
              <h3 class="text-lg font-bold mb-4 text-gray-800">DADOS DO COLABORADOR</h3>
              
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <p class="text-sm font-semibold text-gray-700">NOME COMPLETO:</p>
                  <p class="text-base font-bold uppercase">${employee.name || 'Não informado'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">MATRÍCULA:</p>
                  <p class="text-base font-mono">${employee.matricula || 'Não informado'}</p>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <p class="text-sm font-semibold text-gray-700">CPF:</p>
                  <p class="text-base font-mono">${employee.cpf || 'Não informado'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">SETOR:</p>
                  <p class="text-base capitalize">${employee.setor || 'Não informado'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">FUNÇÃO:</p>
                  <p class="text-base capitalize">${employee.function?.name || employee.funcao || 'Não informado'}</p>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <p class="text-sm font-semibold text-gray-700">ADMISSÃO:</p>
                  <p class="text-base">${employee.admissao ? new Date(employee.admissao).toLocaleDateString('pt-BR') : 'Não informado'}</p>
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-700">STATUS:</p>
                  <p class="text-base uppercase">${employee.status || 'Não informado'}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- STATUS DE CONFIRMAÇÃO DA FICHA -->
          <div class="mb-6">
            <h3 class="text-lg font-bold mb-4 text-gray-800">STATUS DE CONFIRMAÇÃO DA FICHA</h3>

            <div class="bg-gray-50 p-4 rounded-lg">
              ${fichaConfirmation && fichaConfirmation.found ? (
                fichaConfirmation.confirmation.status === 'confirmed' ? `
                  <div class="mb-2">
                    <span class="font-semibold text-green-700">FICHA AUTORIZADA</span>
                  </div>
                  ${fichaConfirmation.confirmation.confirmationCode ? `
                    <div class="text-sm text-gray-600">
                      <span class="font-semibold">Código de Confirmação:</span> ${fichaConfirmation.confirmation.confirmationCode}
                    </div>
                  ` : ''}
                ` : `
                  <div>
                    <span class="font-semibold text-yellow-700">FICHA AUTORIZADA: Aguardando confirmação</span>
                  </div>
                `
              ) : `
                <div>
                  <span class="font-semibold text-yellow-700">FICHA AUTORIZADA: Aguardando confirmação</span>
                </div>
              `}
            </div>
          </div>

          <!-- HISTÓRICO DE EPIs -->
          <div class="mb-8">
            <h3 class="text-lg font-bold mb-4 text-gray-800">HISTÓRICO DE EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL</h3>
            
            <div class="space-y-4">
              ${this.generateDeliveriesHTML(deliveries)}
            </div>
          </div>

          <!-- INFORMAÇÕES DO PROCESSO DIGITAL -->
          <div class="mt-6 bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <h4 class="text-sm font-bold text-blue-800 mb-2">PROCESSO DE CONFIRMAÇÃO DIGITAL</h4>
            <p class="text-xs text-blue-700">
              • Todas as entregas e devoluções são confirmadas digitalmente através de link enviado por e-mail<br/>
              • Cada confirmação gera um código único de rastreabilidade<br/>
              • O sistema registra automaticamente data, hora e IP da confirmação
            </p>
          </div>

          <!-- RODAPÉ -->
          <div class="mt-6 text-center">
            <p class="text-xs text-gray-500">
              Documento gerado automaticamente pelo Sistema SSESMT em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}
            </p>
            ${signatureDeclaration ? `
            <div class="mt-3 border-t border-gray-200 pt-3">
              <p class="text-xs text-gray-600 font-medium mb-1">
                🔐 DOCUMENTO ASSINADO DIGITALMENTE
              </p>
              <p class="text-xs text-gray-500 leading-relaxed">
                Assinado digitalmente pelo <strong>${signatureDeclaration.certificateInfo.companyName}</strong>
                (CNPJ: <strong>${signatureDeclaration.certificateInfo.cnpj}</strong>) com ${signatureDeclaration.certificateInfo.certificateType}.
              </p>
              <p class="text-xs text-gray-500 leading-relaxed mt-1">
                A integridade deste documento é garantida pelo Hash SHA-256:
                <span class="font-mono text-xs">${signatureDeclaration.documentHash.substring(0, 16)}...</span>
              </p>
              <p class="text-xs text-blue-600 mt-1">
                Verifique a autenticidade em: <strong>${signatureDeclaration.validationUrl}/${signatureDeclaration.hashId}</strong>
              </p>
            </div>
            ` : ''}
          </div>
        </div>
      </body>
      </html>
    `;

    return html;
  }

  /**
   * Gera o HTML das entregas de EPI em formato de tabela otimizada
   */
  generateDeliveriesHTML(deliveries) {
    if (!deliveries || deliveries.length === 0) {
      return `
        <div class="bg-gray-50 p-6 rounded-lg text-center">
          <p class="text-gray-500 text-sm">Nenhum histórico de EPI encontrado.</p>
        </div>
      `;
    }

    // Função auxiliar para formatar datas
    const formatDate = (dateString) => {
      if (!dateString || dateString === '-' || dateString === null || dateString === undefined) {
        return '-';
      }

      try {
        // Se já está no formato DD/MM/YYYY, retorna como está
        if (typeof dateString === 'string' && dateString.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          return dateString;
        }

        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '-';

        return date.toLocaleDateString('pt-BR');
      } catch (error) {
        return '-';
      }
    };

    // Função auxiliar para renderizar confirmação
    const renderConfirmation = (delivery) => {
      if (delivery.signature) {
        if (delivery.signature.startsWith('CONF-')) {
          return `
            <span class="text-xs font-mono text-green-700 bg-green-50 px-2 py-1 rounded">
              ${delivery.signature}
            </span>
            <div class="text-xs text-gray-500 mt-1">Confirmado Digitalmente</div>
          `;
        } else {
          return `
            <span class="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded">
              Assinatura Registrada
            </span>
          `;
        }
      } else {
        return `
          <span class="text-xs text-orange-700 bg-orange-50 px-2 py-1 rounded">
            Aguardando Confirmação
          </span>
        `;
      }
    };

    return `
      <table style="width: 100%; border-collapse: collapse; font-size: 0.75rem;">
        <thead>
          <tr style="background-color: #f3f4f6;">
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: left; font-weight: 600;">Descrição do EPI</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">C.A.</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: left; font-weight: 600;">Tipo de Proteção</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">Qtd</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">Data Entrega</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">Data Devolução</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">Próxima Reposição</th>
            <th style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-weight: 600;">Confirmação de Recebimento</th>
          </tr>
        </thead>
        <tbody>
          ${deliveries.map(delivery => `
            <tr>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem;">${delivery.description || 'EPI não informado'}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center; font-family: monospace;">${delivery.equipmentCA || '-'}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem;">${delivery.protectionType || 'Não especificado'}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center;">${delivery.quantity || '-'}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center;">${formatDate(delivery.deliveryDate)}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center;">${formatDate(delivery.returnDate)}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center;">${formatDate(delivery.nextReplacement)}</td>
              <td style="border: 1px solid #d1d5db; padding: 0.5rem; text-align: center;">${renderConfirmation(delivery)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  /**
   * Adiciona declaração de integridade a um PDF existente
   * @param {Buffer} pdfBuffer - Buffer do PDF original
   * @param {Object} signatureDeclaration - Informações para declaração de integridade
   */
  async addSignatureDeclarationToPDF(pdfBuffer, signatureDeclaration) {
    console.log('🔧 Iniciando adição de declaração ao PDF existente...');

    try {
      const { PDFDocument, rgb } = require('pdf-lib');

      // Carregar o PDF original
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();

      console.log(`📄 PDF carregado: ${pages.length} página(s), ${width}x${height}`);

      // Preparar texto da declaração
      const declarationText = [
        '🔐 DOCUMENTO ASSINADO DIGITALMENTE',
        `Assinado digitalmente pelo ${signatureDeclaration.certificateInfo.companyName}`,
        `(CNPJ: ${signatureDeclaration.certificateInfo.cnpj}) com ${signatureDeclaration.certificateInfo.certificateType}.`,
        `A integridade deste documento é garantida pelo Hash SHA-256: ${signatureDeclaration.documentHash.substring(0, 16)}...`,
        `Verifique a autenticidade em: ${signatureDeclaration.validationUrl}/${signatureDeclaration.hashId}`
      ];

      // Adicionar declaração no rodapé
      let yPosition = 50; // Posição inicial no rodapé
      const fontSize = 8;
      const lineHeight = 10;

      declarationText.forEach((line, index) => {
        firstPage.drawText(line, {
          x: 50,
          y: yPosition - (index * lineHeight),
          size: fontSize,
          color: index === 0 ? rgb(0.2, 0.2, 0.6) : rgb(0.3, 0.3, 0.3), // Primeira linha em azul
        });
      });

      console.log('✅ Declaração de integridade adicionada ao PDF');

      // Retornar PDF modificado
      const modifiedPdfBytes = await pdfDoc.save();
      return Buffer.from(modifiedPdfBytes);

    } catch (error) {
      console.error('❌ Erro ao adicionar declaração ao PDF:', error.message);
      console.log('⚠️ Retornando PDF original sem declaração');
      return pdfBuffer;
    }
  }

  /**
   * Gera PDF da ficha de EPI
   * @param {Object} formData - Dados do formulário
   * @param {Object} signatureDeclaration - Informações para declaração de integridade (opcional)
   */
  async generateEPIFormPDF(formData, signatureDeclaration = null) {
    let page = null;
    try {
      console.log('📄 Iniciando geração de PDF da ficha de EPI...');
      // Log removido por segurança
      // Inicializar browser se necessário
      if (!this.browser) {
        console.log('🚀 Inicializando Puppeteer...');
        await this.init();
      }

      // Criar nova página
      page = await this.browser.newPage();
      console.log('📄 Nova página criada');

      // Configurar página para A4
      await page.setViewport({
        width: 794,  // A4 width in pixels at 96 DPI
        height: 1123, // A4 height in pixels at 96 DPI
        deviceScaleFactor: 1
      });
      console.log('📐 Viewport configurado');

      // Gerar HTML da ficha
      console.log('🔧 Gerando HTML...');
      const html = this.generateEPIFormHTML(formData, signatureDeclaration);

      // Debug: sempre salvar HTML para verificação
      try {
        const fs = require('fs').promises;
        const path = require('path');
        const debugPath = path.join(__dirname, '../../temp/debug-epi-form.html');
        await fs.mkdir(path.dirname(debugPath), { recursive: true });
        await fs.writeFile(debugPath, html);
        // Debug log removido por segurança
      } catch (debugError) {
        // Log de objeto removido por segurança
      }

      // Carregar HTML na página
      console.log('📝 Carregando HTML na página...');
      await page.setContent(html, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      console.log('✅ HTML carregado');

      // Aguardar um pouco para garantir que tudo foi renderizado
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Configurações do PDF - idênticas ao formato A4 original
      const pdfOptions = {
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
      };

      // Gerar PDF
      console.log('📄 Gerando PDF...');
      const pdfBuffer = await page.pdf(pdfOptions);
      console.log('✅ PDF gerado, tamanho:', pdfBuffer.length, 'bytes');

      // Verificar se o buffer não está vazio
      if (!pdfBuffer || pdfBuffer.length === 0) {
        throw new Error('PDF buffer está vazio');
      }

      return pdfBuffer;

    } catch (error) {
      console.error('❌ Erro ao gerar PDF da ficha de EPI:', error);
      console.error('Stack trace:', error.stack);
      throw error;
    } finally {
      // Sempre fechar a página
      if (page) {
        try {
          await page.close();
          console.log('📄 Página fechada');
        } catch (closeError) {
          console.error('⚠️ Erro ao fechar página:', closeError);
        }
      }
    }
  }

  /**
   * Gera PDF e salva em arquivo temporário
   */
  async generateEPIFormPDFFile(formData, filename = null) {
    try {
      const pdfBuffer = await this.generateEPIFormPDF(formData);

      const tempDir = path.join(__dirname, '../../temp');
      await fs.mkdir(tempDir, { recursive: true });

      const fileName = filename || `ficha_epi_${formData.employee.matricula}_${Date.now()}.pdf`;
      const filePath = path.join(tempDir, fileName);

      await fs.writeFile(filePath, pdfBuffer);

      console.log(`📁 PDF salvo em: ${filePath}`);
      return {
        buffer: pdfBuffer,
        filePath,
        fileName
      };

    } catch (error) {
      console.error('❌ Erro ao salvar PDF da ficha de EPI:', error);
      throw error;
    }
  }

  /**
   * Limpa arquivos temporários antigos
   */
  async cleanupTempFiles(maxAge = 24 * 60 * 60 * 1000) { // 24 horas
    try {
      const tempDir = path.join(__dirname, '../../temp');
      const files = await fs.readdir(tempDir);
      const now = Date.now();

      for (const file of files) {
        if (file.endsWith('.pdf')) {
          const filePath = path.join(tempDir, file);
          const stats = await fs.stat(filePath);

          if (now - stats.mtime.getTime() > maxAge) {
            await fs.unlink(filePath);
            console.log(`🗑️  Arquivo temporário removido: ${file}`);
          }
        }
      }
    } catch (error) {
      console.error('❌ Erro ao limpar arquivos temporários:', error);
    }
  }
}

// Instância singleton
const epiPdfService = new EPIPdfService();

module.exports = epiPdfService;
