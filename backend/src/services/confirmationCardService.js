const PDFDocument = require('pdfkit');

class ConfirmationCardService {

  /**
   * Gera PDF do card de confirmação
   */
  async generateConfirmationCardPDF(confirmationData) {
    try {
      console.log('📄 Gerando PDF do card de confirmação...');

      // Criar novo documento PDF com configurações A4 otimizadas
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        bufferPages: true
      });

      // Definir dimensões da página A4
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const margin = 40;
      const contentWidth = pageWidth - (margin * 2);
      
      // Buffer para armazenar o PDF
      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      
      // Promise para aguardar a conclusão
      const pdfPromise = new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

      // CABEÇALHO
      doc.fontSize(18)
         .font('Helvetica-Bold')
         .text('CARD DE CONFIRMAÇÃO DIGITAL',
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });

      doc.moveDown(1);

      // INFORMAÇÕES DO COLABORADOR
      this.addSection(doc, 'DADOS DO COLABORADOR', margin, contentWidth);
      
      doc.fontSize(12)
         .font('Helvetica')
         .text(`Nome: ${confirmationData.employee?.name || 'N/A'}`, margin + 10, doc.y + 10)
         .text(`Matrícula: ${confirmationData.employee?.matricula || 'N/A'}`, margin + 10, doc.y + 5)
         .text(`Unidade: ${confirmationData.employee?.unit?.name || 'N/A'}`, margin + 10, doc.y + 5);

      doc.moveDown(1);

      // INFORMAÇÕES DA CONFIRMAÇÃO
      this.addSection(doc, 'DADOS DA CONFIRMAÇÃO', margin, contentWidth);
      
      const statusText = this.getStatusText(confirmationData.status);
      const typeText = this.getTypeText(confirmationData.type);
      
      doc.fontSize(12)
         .font('Helvetica')
         .text(`Código: ${confirmationData.verificationCode || 'N/A'}`, margin + 10, doc.y + 10)
         .text(`Tipo: ${typeText}`, margin + 10, doc.y + 5)
         .text(`Status: ${statusText}`, margin + 10, doc.y + 5)
         .text(`Criado em: ${this.formatDate(confirmationData.createdAt)}`, margin + 10, doc.y + 5);

      if (confirmationData.confirmedAt) {
        doc.text(`Confirmado em: ${this.formatDate(confirmationData.confirmedAt)}`, margin + 10, doc.y + 5);
      }

      if (confirmationData.expiresAt) {
        doc.text(`Expira em: ${this.formatDate(confirmationData.expiresAt)}`, margin + 10, doc.y + 5);
      }

      doc.moveDown(1);

      // DETALHES DO EPI/TREINAMENTO
      if (confirmationData.equipment) {
        this.addSection(doc, 'DETALHES DO EPI', margin, contentWidth);
        
        doc.fontSize(12)
           .font('Helvetica')
           .text(`Descrição: ${confirmationData.equipment.description || 'N/A'}`, margin + 10, doc.y + 10);
           
        if (confirmationData.equipment.ca) {
          doc.text(`C.A.: ${confirmationData.equipment.ca}`, margin + 10, doc.y + 5);
        }

        doc.moveDown(1);
      }

      // DADOS DE AUDITORIA
      if (confirmationData.status === 'confirmed') {
        this.addSection(doc, 'DADOS DE AUDITORIA', margin, contentWidth);
        
        doc.fontSize(12)
           .font('Helvetica');

        if (confirmationData.ipAddress) {
          doc.text(`IP do Dispositivo: ${confirmationData.ipAddress}`, margin + 10, doc.y + 10);
        }

        if (confirmationData.confirmationData?.device) {
          doc.text(`Dispositivo: ${confirmationData.confirmationData.device}`, margin + 10, doc.y + 5);
        }

        if (confirmationData.geocodedAddress) {
          doc.text(`Localização: ${confirmationData.geocodedAddress}`, margin + 10, doc.y + 5);
        }

        if (confirmationData.confirmationData?.timestamp) {
          doc.text(`Timestamp: ${this.formatDate(confirmationData.confirmationData.timestamp)}`, margin + 10, doc.y + 5);
        }

        doc.moveDown(1);
      }

      // RODAPÉ
      doc.fontSize(10)
         .font('Helvetica')
         .text(`Documento gerado em ${this.formatDate(new Date())}`,
           margin, pageHeight - 60, {
             width: contentWidth,
             align: 'center'
           });

      // Finalizar documento
      doc.end();
      
      // Aguardar conclusão
      const pdfBuffer = await pdfPromise;
      
      console.log('✅ PDF do card de confirmação gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');
      
      return pdfBuffer;
      
    } catch (error) {
      console.error('❌ Erro ao gerar PDF do card de confirmação:', error);
      throw error;
    }
  }

  /**
   * Adiciona uma seção com título
   */
  addSection(doc, title, startX, contentWidth) {
    const currentY = doc.y;
    
    // Fundo da seção
    doc.rect(startX, currentY, contentWidth, 25)
       .fillAndStroke('#f0f0f0', '#cccccc');

    // Título da seção
    doc.fillColor('#000000')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text(title, startX + 10, currentY + 7);

    doc.y = currentY + 25;
  }

  /**
   * Formata data para exibição
   */
  formatDate(date) {
    if (!date) return 'N/A';
    
    try {
      const d = new Date(date);
      return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Data inválida';
    }
  }

  /**
   * Converte status para texto legível
   */
  getStatusText(status) {
    const statusMap = {
      'pending': 'Pendente',
      'confirmed': 'Confirmado',
      'expired': 'Expirado',
      'failed': 'Falhou'
    };
    
    return statusMap[status] || status;
  }

  /**
   * Converte tipo para texto legível
   */
  getTypeText(type) {
    const typeMap = {
      'EPI': 'EPI',
      'TRAINING': 'Treinamento',
      'FICHA': 'Ficha de EPI',
      'ALERT': 'Alerta',
      'AUDIT': 'Auditoria'
    };
    
    return typeMap[type] || type;
  }
}

module.exports = new ConfirmationCardService();
