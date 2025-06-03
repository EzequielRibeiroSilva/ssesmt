const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

class PDFGeneratorService {
  constructor() {
    this.pageMargin = 50;
    this.primaryColor = '#0b8fac';
    this.secondaryColor = '#666666';
    this.lightGray = '#f5f5f5';
  }

  /**
   * Gera PDF de certificado de assinatura individual
   * @param {Object} signatureData - Dados completos da assinatura
   * @param {Object} verificationData - Dados de verificação
   * @param {Object} certificateData - Dados do certificado
   * @returns {Promise<Buffer>} Buffer do PDF gerado
   */
  async generateSignatureCertificate(signatureData, verificationData, certificateData) {
    try {
      console.log('📄 Gerando certificado PDF de assinatura...');

      const doc = new PDFDocument({
        size: 'A4',
        margin: this.pageMargin,
        info: {
          Title: 'Certificado de Assinatura Digital - SSESMT',
          Author: 'Sistema SSESMT',
          Subject: `Certificado de Assinatura - ${signatureData.employee?.name}`,
          Creator: 'SSESMT - Sistema de Segurança e Saúde no Trabalho'
        }
      });

      // Buffer para armazenar o PDF
      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));

      // Cabeçalho
      await this.addHeader(doc, 'CERTIFICADO DE ASSINATURA DIGITAL');

      // Informações do funcionário
      this.addEmployeeSection(doc, signatureData);

      // Informações do documento
      this.addDocumentSection(doc, signatureData);

      // Dados de verificação
      this.addVerificationSection(doc, verificationData);

      // Dados técnicos
      this.addTechnicalSection(doc, signatureData, certificateData);

      // QR Code para verificação
      await this.addQRCodeSection(doc, signatureData.id);

      // Rodapé
      this.addFooter(doc);

      // Finalizar documento
      doc.end();

      // Retornar promise com o buffer
      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ PDF gerado com sucesso');
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('❌ Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Adiciona cabeçalho ao PDF
   */
  async addHeader(doc, title) {
    // Logo/Título principal
    doc.fontSize(24)
       .fillColor(this.primaryColor)
       .text('SSESMT', this.pageMargin, this.pageMargin, { align: 'center' });

    doc.fontSize(16)
       .fillColor(this.secondaryColor)
       .text(title, this.pageMargin, doc.y + 10, { align: 'center' });

    // Linha separadora
    doc.moveTo(this.pageMargin, doc.y + 20)
       .lineTo(doc.page.width - this.pageMargin, doc.y + 20)
       .strokeColor(this.primaryColor)
       .lineWidth(2)
       .stroke();

    doc.y += 40;
  }

  /**
   * Adiciona seção de informações do funcionário
   */
  addEmployeeSection(doc, signatureData) {
    this.addSectionTitle(doc, 'DADOS DO FUNCIONÁRIO');

    const employee = signatureData.employee;
    this.addInfoRow(doc, 'Nome:', employee?.name || 'N/A');
    this.addInfoRow(doc, 'Matrícula:', employee?.matricula || 'N/A');
    this.addInfoRow(doc, 'Setor:', employee?.setor || 'N/A');
    this.addInfoRow(doc, 'Função:', employee?.funcao || 'N/A');

    doc.y += 20;
  }

  /**
   * Adiciona seção de informações do documento
   */
  addDocumentSection(doc, signatureData) {
    this.addSectionTitle(doc, 'DADOS DO DOCUMENTO');

    const document = signatureData.document;
    this.addInfoRow(doc, 'Tipo:', document?.type || 'N/A');
    this.addInfoRow(doc, 'ID do Documento:', signatureData.id);
    this.addInfoRow(doc, 'Data de Entrega:', this.formatDate(document?.deliveryDate));
    
    if (document?.equipment) {
      this.addInfoRow(doc, 'EPI:', document.equipment.description || 'N/A');
      this.addInfoRow(doc, 'C.A.:', document.equipment.ca || 'N/A');
      this.addInfoRow(doc, 'Quantidade:', document.quantity || 'N/A');
    }

    doc.y += 20;
  }

  /**
   * Adiciona seção de verificação
   */
  addVerificationSection(doc, verificationData) {
    this.addSectionTitle(doc, 'DADOS DE VERIFICAÇÃO');

    const status = verificationData?.overall_status || 'N/A';
    const confidence = verificationData?.confidence_score || 0;
    
    this.addInfoRow(doc, 'Status:', this.translateStatus(status));
    this.addInfoRow(doc, 'Nível de Confiança:', `${confidence}%`);
    this.addInfoRow(doc, 'Data de Verificação:', this.formatDate(verificationData?.verification_timestamp));

    // Status com cor
    const statusColor = this.getStatusColor(status);
    doc.fillColor(statusColor);

    doc.y += 20;
  }

  /**
   * Adiciona seção técnica
   */
  addTechnicalSection(doc, signatureData, certificateData) {
    this.addSectionTitle(doc, 'DADOS TÉCNICOS');

    this.addInfoRow(doc, 'Carimbo de Tempo:', this.formatDate(signatureData.timestamp));
    this.addInfoRow(doc, 'Dispositivo:', signatureData.deviceFingerprint || 'N/A');
    this.addInfoRow(doc, 'Hash de Integridade:', this.truncateHash(signatureData.integrityHash));
    
    if (signatureData.geolocation) {
      this.addInfoRow(doc, 'Localização:', 'Disponível');
    } else {
      this.addInfoRow(doc, 'Localização:', 'Não disponível');
    }

    this.addInfoRow(doc, 'Sistema:', certificateData?.issuer || 'Sistema Legado SSESMT');

    doc.y += 20;
  }

  /**
   * Adiciona QR Code para verificação
   */
  async addQRCodeSection(doc, signatureId) {
    this.addSectionTitle(doc, 'VERIFICAÇÃO ONLINE');

    // URL para verificação (ajustar conforme necessário)
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-signature/${signatureId}`;
    
    try {
      // Gerar QR Code
      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 150,
        margin: 2,
        color: {
          dark: this.primaryColor,
          light: '#FFFFFF'
        }
      });

      // Converter data URL para buffer
      const qrBuffer = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

      // Adicionar QR Code ao PDF
      doc.image(qrBuffer, doc.x, doc.y, { width: 100 });
      
      // Texto explicativo ao lado do QR Code
      doc.fontSize(10)
         .fillColor(this.secondaryColor)
         .text('Escaneie o QR Code para verificar\na autenticidade desta assinatura online', 
               doc.x + 120, doc.y - 80, { width: 200 });

    } catch (error) {
      console.warn('⚠️ Erro ao gerar QR Code:', error);
      doc.fontSize(10)
         .fillColor(this.secondaryColor)
         .text(`Verificação online: ${verificationUrl}`, doc.x, doc.y, { width: 400 });
    }

    doc.y += 120;
  }

  /**
   * Adiciona rodapé
   */
  addFooter(doc) {
    const footerY = doc.page.height - 100;
    
    // Linha separadora
    doc.moveTo(this.pageMargin, footerY)
       .lineTo(doc.page.width - this.pageMargin, footerY)
       .strokeColor(this.lightGray)
       .lineWidth(1)
       .stroke();

    // Texto do rodapé
    doc.fontSize(8)
       .fillColor(this.secondaryColor)
       .text('Este documento foi gerado automaticamente pelo Sistema SSESMT', 
             this.pageMargin, footerY + 10, { align: 'center' });
    
    doc.text(`Gerado em: ${this.formatDate(new Date())}`, 
             this.pageMargin, footerY + 25, { align: 'center' });
  }

  /**
   * Adiciona título de seção
   */
  addSectionTitle(doc, title) {
    doc.fontSize(14)
       .fillColor(this.primaryColor)
       .text(title, this.pageMargin, doc.y);
    
    doc.y += 20;
  }

  /**
   * Adiciona linha de informação
   */
  addInfoRow(doc, label, value) {
    const startY = doc.y;
    
    doc.fontSize(10)
       .fillColor(this.secondaryColor)
       .text(label, this.pageMargin, startY, { width: 150 });
    
    doc.fontSize(10)
       .fillColor('#000000')
       .text(value, this.pageMargin + 150, startY, { width: 300 });
    
    doc.y = startY + 15;
  }

  /**
   * Utilitários
   */
  formatDate(date) {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('pt-BR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  translateStatus(status) {
    switch (status) {
      case 'verified':
      case 'verificada': return 'Verificada';
      case 'tampered': return 'Violada';
      case 'suspicious': return 'Suspeita';
      default: return status;
    }
  }

  getStatusColor(status) {
    switch (status) {
      case 'verified':
      case 'verificada': return '#10b981';
      case 'tampered': return '#ef4444';
      case 'suspicious': return '#f59e0b';
      default: return this.secondaryColor;
    }
  }

  truncateHash(hash) {
    if (!hash) return 'N/A';
    return `${hash.substring(0, 16)}...`;
  }

  /**
   * Gera relatório consolidado de assinaturas do funcionário
   */
  async generateEmployeeReport(data) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          margin: 50,
          size: 'A4'
        });

        const buffers = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Cabeçalho do relatório
        this.addEmployeeReportHeader(doc, data);

        // Resumo estatístico
        this.addEmployeeStatistics(doc, data.statistics);

        // Lista de assinaturas
        this.addEmployeeSignaturesList(doc, data.signatures);

        // Rodapé
        this.addEmployeeReportFooter(doc, data.generatedAt);

        doc.end();

      } catch (error) {
        console.error('❌ Erro ao gerar PDF do relatório:', error);
        reject(error);
      }
    });
  }

  /**
   * Adiciona cabeçalho do relatório do funcionário
   */
  addEmployeeReportHeader(doc, data) {
    const { employee } = data;

    // Logo e título
    doc.fontSize(20)
       .fillColor('#0b8fac')
       .text('RELATÓRIO INDIVIDUAL DE SEGURANÇA', 50, 50, { align: 'center' });

    doc.fontSize(16)
       .fillColor('#666')
       .text('Sistema de Gestão de EPIs - SSESMT', 50, 80, { align: 'center' });

    // Linha separadora
    doc.moveTo(50, 110)
       .lineTo(545, 110)
       .strokeColor('#0b8fac')
       .lineWidth(2)
       .stroke();

    // Dados do funcionário
    let yPos = 130;
    doc.fontSize(14)
       .fillColor('#333')
       .text('DADOS DO FUNCIONÁRIO', 50, yPos, { underline: true });

    yPos += 25;
    doc.fontSize(12)
       .fillColor('#000')
       .text(`Nome: ${employee.name}`, 50, yPos);

    yPos += 20;
    doc.text(`Matrícula: ${employee.matricula}`, 50, yPos)
       .text(`Setor: ${employee.setor}`, 300, yPos);

    yPos += 20;
    doc.text(`Função: ${employee.funcao}`, 50, yPos)
       .text(`Status: ${employee.status}`, 300, yPos);

    if (employee.admissao) {
      yPos += 20;
      const admissaoFormatted = new Date(employee.admissao).toLocaleDateString('pt-BR');
      doc.text(`Data de Admissão: ${admissaoFormatted}`, 50, yPos);
    }

    doc.y = yPos + 40;
  }

  /**
   * Adiciona estatísticas do funcionário
   */
  addEmployeeStatistics(doc, statistics) {
    let yPos = doc.y;

    // Título da seção
    doc.fontSize(14)
       .fillColor('#333')
       .text('RESUMO ESTATÍSTICO', 50, yPos, { underline: true });

    yPos += 30;

    // Estatísticas em formato de lista
    const stats = [
      { label: 'Total de Assinaturas', value: statistics.totalSignatures },
      { label: 'Entregas Realizadas', value: statistics.totalDeliveries },
      { label: 'Devoluções Realizadas', value: statistics.totalReturns },
      { label: 'EPIs Ativos', value: statistics.activeEPIs },
      { label: 'EPIs Vencidos', value: statistics.expiredEPIs },
      { label: 'Taxa de Conformidade', value: `${statistics.complianceRate}%` }
    ];

    stats.forEach(stat => {
      doc.fontSize(12)
         .fillColor('#000')
         .text(`${stat.label}: `, 50, yPos, { continued: true })
         .fillColor('#0b8fac')
         .text(stat.value.toString());
      yPos += 20;
    });

    doc.y = yPos + 20;
  }

  addEmployeeSignaturesList(doc, signatures) {
    if (doc.y > 600) {
      doc.addPage();
    }

    let yPos = doc.y;

    doc.fontSize(14)
       .fillColor('#333')
       .text('HISTÓRICO DE ASSINATURAS', 50, yPos, { underline: true });

    yPos += 30;

    doc.fontSize(10)
       .fillColor('#666')
       .text('Data', 50, yPos)
       .text('EPI', 120, yPos)
       .text('C.A.', 350, yPos)
       .text('Qtd', 400, yPos)
       .text('Status', 450, yPos);

    yPos += 20;

    doc.moveTo(50, yPos)
       .lineTo(545, yPos)
       .strokeColor('#dee2e6')
       .stroke();

    yPos += 10;

    const maxSignatures = Math.min(signatures.length, 20);

    for (let i = 0; i < maxSignatures; i++) {
      const signature = signatures[i];

      if (yPos > 750) {
        doc.addPage();
        yPos = 50;
      }

      const dateFormatted = new Date(signature.date).toLocaleDateString('pt-BR');

      if (i % 2 === 0) {
        doc.rect(50, yPos - 5, 495, 18)
           .fillColor('#f8f9fa')
           .fill();
      }

      doc.fontSize(9)
         .fillColor('#333')
         .text(dateFormatted, 50, yPos)
         .text(signature.equipment.description.substring(0, 30), 120, yPos)
         .text(signature.equipment.ca, 350, yPos)
         .text(signature.quantity.toString(), 400, yPos)
         .text(signature.status, 450, yPos);

      yPos += 18;
    }

    if (signatures.length > 20) {
      yPos += 20;
      doc.fontSize(10)
         .fillColor('#666')
         .text(`* Mostrando as 20 assinaturas mais recentes de ${signatures.length} total.`, 50, yPos);
    }

    doc.y = yPos + 20;
  }

  addEmployeeReportFooter(doc, generatedAt) {
    const pageCount = doc.bufferedPageRange().count;

    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);

      doc.moveTo(50, 750)
         .lineTo(545, 750)
         .strokeColor('#dee2e6')
         .stroke();

      doc.fontSize(8)
         .fillColor('#666')
         .text(`Relatório gerado em: ${new Date(generatedAt).toLocaleString('pt-BR')}`, 50, 760)
         .text(`Página ${i + 1} de ${pageCount}`, 450, 760)
         .text('Sistema SSESMT - Gestão de EPIs', 50, 775);
    }
  }

  /**
   * Gera ficha de EPI oficial do funcionário (layout idêntico à aplicação)
   */
  async generateEPIForm(formData) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          margin: 20,
          size: 'A4'
        });

        const buffers = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });

        // Layout oficial da ficha de EPI
        this.addOfficialEPIFormLayout(doc, formData);

        doc.end();

      } catch (error) {
        console.error('❌ Erro ao gerar PDF da ficha de EPI:', error);
        reject(error);
      }
    });
  }

  /**
   * Adiciona layout oficial completo da ficha de EPI
   */
  addOfficialEPIFormLayout(doc, formData) {
    const { employee, company, deliveries } = formData;
    let currentY = 30;

    // Borda externa da ficha
    doc.rect(20, 20, 555, 750).stroke();

    // CABEÇALHO 1: FICHA DE ENTREGA DE E.P.I
    doc.rect(20, 20, 555, 30).fillAndStroke('#D3D3D3', '#000000');
    doc.fillColor('#000000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('FICHA DE ENTREGA DE E.P.I - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL', 25, 32, {
         width: 545,
         align: 'center'
       });

    currentY = 50;

    // CABEÇALHO 2: SETOR DE SEGURANÇA
    doc.rect(20, currentY, 555, 30).fillAndStroke('#FFFFFF', '#000000');
    doc.fillColor('#000000')
       .fontSize(10)
       .font('Helvetica-Bold')
       .text('SETOR DE SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.', 25, currentY + 12, {
         width: 545,
         align: 'center'
       });

    currentY = 80;

    // LINHA 1: Nome, Matrícula, Status, Setor
    this.addEmployeeInfoRow1(doc, currentY, employee);
    currentY += 30;

    // LINHA 2: Função, Admissão, Empresa, CNPJ
    this.addEmployeeInfoRow2(doc, currentY, employee, company);
    currentY += 30;

    // SEÇÃO DE DECLARAÇÃO
    currentY = this.addDeclarationSection(doc, currentY);

    // HISTÓRICO DE ENTREGAS
    this.addEPIHistoryTable(doc, currentY, deliveries);
  }

  /**
   * Adiciona primeira linha de dados do funcionário (Nome, Matrícula, Status, Setor)
   */
  addEmployeeInfoRow1(doc, yPos, employee) {
    // Linha completa com bordas
    doc.rect(20, yPos, 555, 30).stroke();

    // Nome (40% da largura)
    doc.rect(20, yPos, 222, 30).stroke();
    doc.fontSize(9)
       .font('Helvetica')
       .fillColor('#000000')
       .text('Nome:', 25, yPos + 12)
       .font('Helvetica-Bold')
       .text(employee.name, 55, yPos + 12);

    // Matrícula (20% da largura)
    doc.rect(242, yPos, 111, 30).stroke();
    doc.font('Helvetica')
       .text('Matrícula:', 247, yPos + 12)
       .font('Helvetica-Bold')
       .text(employee.matricula, 290, yPos + 12);

    // Status (20% da largura)
    doc.rect(353, yPos, 111, 30).stroke();
    doc.font('Helvetica')
       .text('Status:', 358, yPos + 12)
       .font('Helvetica-Bold')
       .text(employee.status, 390, yPos + 12);

    // Setor (20% da largura)
    doc.rect(464, yPos, 111, 30).stroke();
    doc.font('Helvetica')
       .text('Setor:', 469, yPos + 12)
       .font('Helvetica-Bold')
       .text(employee.setor, 495, yPos + 12);
  }

  /**
   * Adiciona segunda linha de dados do funcionário (Função, Admissão, Empresa, CNPJ)
   */
  addEmployeeInfoRow2(doc, yPos, employee, company) {
    // Linha completa com bordas
    doc.rect(20, yPos, 555, 30).stroke();

    // Função (25% da largura)
    doc.rect(20, yPos, 138, 30).stroke();
    doc.fontSize(9)
       .font('Helvetica')
       .fillColor('#000000')
       .text('Função:', 25, yPos + 12)
       .font('Helvetica-Bold')
       .text(employee.funcao, 60, yPos + 12);

    // Admissão (25% da largura)
    doc.rect(158, yPos, 138, 30).stroke();
    const admissaoFormatted = employee.admissao
      ? new Date(employee.admissao).toLocaleDateString('pt-BR')
      : '-';
    doc.font('Helvetica')
       .text('Admissão:', 163, yPos + 12)
       .font('Helvetica-Bold')
       .text(admissaoFormatted, 210, yPos + 12);

    // Empresa (25% da largura)
    doc.rect(296, yPos, 138, 30).stroke();
    doc.font('Helvetica')
       .text('Empresa:', 301, yPos + 12)
       .font('Helvetica-Bold')
       .text(company?.name || 'Não informado', 340, yPos + 12);

    // CNPJ (25% da largura)
    doc.rect(434, yPos, 141, 30).stroke();
    doc.font('Helvetica')
       .text('CNPJ:', 439, yPos + 12)
       .font('Helvetica-Bold')
       .text(company?.cnpj || 'Não informado', 470, yPos + 12);
  }

  /**
   * Adiciona seção de declaração oficial
   */
  addDeclarationSection(doc, yPos) {
    // Seção de declaração com altura de 230px
    doc.rect(20, yPos, 555, 230).stroke();

    // Título "Declaro que:"
    doc.fontSize(9)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('Declaro que:', 30, yPos + 20);

    // Texto 1
    doc.fontSize(9)
       .font('Helvetica')
       .text('1 - Recebi da empresa os equipamentos de proteção individual – EPI abaixo relacionados, comprometendo-me a utilizá-los na execução de minhas tarefas e atividades, zelando pela sua conservação e devolvê-los em caso de desligamento.', 30, yPos + 45, {
         width: 535,
         align: 'justify'
       });

    // Texto 2
    doc.text('2 - Estou ciente de que o descumprimento das normas implicará em medidas cabíveis, conforme a legislação vigente.', 30, yPos + 105, {
       width: 535,
       align: 'justify'
    });

    // Texto 3
    doc.text('3 - Caso ocorra perda ou dano dos equipamentos, autorizo a dedução dos valores do meu salário, conforme estipulado pela empresa.', 30, yPos + 145, {
       width: 535,
       align: 'justify'
    });

    return yPos + 230;
  }

  /**
   * Adiciona tabela oficial de histórico de EPIs
   */
  addEPIHistoryTable(doc, yPos, deliveries) {
    // Título "Histórico de Entregas"
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('Histórico de Entregas', 20, yPos + 10, { align: 'center', width: 555 });

    yPos += 30;

    // Cabeçalho da tabela
    const tableY = yPos;
    const rowHeight = 25;
    const colWidths = [60, 150, 100, 40, 80, 80, 85]; // Larguras das colunas
    const colHeaders = ['C.A.', 'Descrição do EPI', 'Tipo de Proteção', 'Qtd', 'Data Entrega', 'Data Devolução', 'Assinatura do Colaborador'];

    // Desenhar cabeçalho
    let currentX = 20;
    colHeaders.forEach((header, index) => {
      doc.rect(currentX, tableY, colWidths[index], rowHeight).stroke();
      doc.fontSize(8)
         .font('Helvetica-Bold')
         .text(header, currentX + 2, tableY + 8, {
           width: colWidths[index] - 4,
           align: 'center'
         });
      currentX += colWidths[index];
    });

    // Dados das entregas
    let currentRowY = tableY + rowHeight;
    deliveries.forEach((delivery) => {
      if (currentRowY > 750) {
        doc.addPage();
        currentRowY = 50;
      }

      currentX = 20;
      const rowData = [
        delivery.equipment?.ca || '-',
        delivery.equipment?.description || '-',
        delivery.equipment?.protectionType || 'Não especificado',
        delivery.quantity?.toString() || '-',
        delivery.deliveryType === 'entrega' ? (delivery.deliveryDate || '-') : '-',
        delivery.deliveryType === 'devolucao' ? (delivery.deliveryDate || '-') : (delivery.returnDate || '-'),
        delivery.signature ? '[Assinatura]' : '-'
      ];

      // Desenhar células da linha
      rowData.forEach((data, index) => {
        doc.rect(currentX, currentRowY, colWidths[index], rowHeight).stroke();

        if (index === 6 && delivery.signature) {
          // Para assinatura, tentar inserir a imagem se possível
          doc.fontSize(7)
             .font('Helvetica')
             .text('[Assinatura Digital]', currentX + 2, currentRowY + 8, {
               width: colWidths[index] - 4,
               align: 'center'
             });
        } else {
          doc.fontSize(7)
             .font('Helvetica')
             .text(data, currentX + 2, currentRowY + 8, {
               width: colWidths[index] - 4,
               align: 'center'
             });
        }

        currentX += colWidths[index];
      });

      currentRowY += rowHeight;
    });

    // Se não há entregas, mostrar linha vazia
    if (deliveries.length === 0) {
      currentX = 20;
      colWidths.forEach((width) => {
        doc.rect(currentX, currentRowY, width, rowHeight).stroke();
        currentX += width;
      });

      doc.fontSize(8)
         .font('Helvetica')
         .text('Nenhum histórico encontrado.', 20, currentRowY + 8, {
           width: 555,
           align: 'center'
         });
    }
  }
}

module.exports = new PDFGeneratorService();
