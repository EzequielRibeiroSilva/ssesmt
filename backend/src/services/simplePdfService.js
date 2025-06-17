const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class SimplePDFService {

  /**
   * Gera PDF profissional da ficha de EPI com layout idêntico ao frontend
   */
  async generateSimpleEPIFormPDF(formData) {
    try {
      console.log('📄 Gerando PDF simples da ficha de EPI...');
      
      const { employee, unit, company, deliveries } = formData;
      
      // Criar novo documento PDF com configurações A4 otimizadas
      const doc = new PDFDocument({
        size: 'A4',
        margin: 30, // Margens reduzidas para melhor aproveitamento
        bufferPages: true
      });

      // Definir dimensões da página A4 (595.28 x 841.89 pontos)
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const margin = 30;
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
      
      // CABEÇALHO - Títulos centralizados sem quebra de linha
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .text('FICHA DE ENTREGA DE E.P.I. - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL',
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });

      doc.moveDown(0.3);

      doc.fontSize(10)
         .font('Helvetica')
         .text('SETOR SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.',
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });
      
      doc.moveDown(1);
      
      // INFORMAÇÕES DA EMPRESA
      doc.fontSize(11)
         .font('Helvetica-Bold')
         .text('INFORMAÇÕES DA EMPRESA', margin, doc.y, {
           width: contentWidth,
           align: 'left'
         });

      // Linha horizontal abaixo do título
      const titleY1 = doc.y;
      doc.moveTo(margin, titleY1 + 2)
         .lineTo(pageWidth - margin, titleY1 + 2)
         .stroke();

      doc.moveDown(0.5);

      doc.fontSize(9)
         .font('Helvetica');

      // Layout organizado das informações da empresa
      let currentY = doc.y;

      doc.text(`EMPRESA: ${company.name || 'Não informado'}`, margin, currentY);
      currentY += 12;

      doc.text(`CNPJ: ${unit.cnpj || company.cnpj || 'Não informado'}`, margin, currentY);
      currentY += 12;

      doc.text(`UNIDADE: ${unit.name || 'Unidade Principal'}`, margin, currentY);

      if (unit.address || company.address) {
        currentY += 12;
        doc.text(`ENDEREÇO: ${unit.address || company.address}`, margin, currentY);
      }

      doc.y = currentY + 20;

      // DADOS DO COLABORADOR
      doc.fontSize(11)
         .font('Helvetica-Bold')
         .text('DADOS DO COLABORADOR', margin, doc.y, {
           width: contentWidth,
           align: 'left'
         });

      // Linha horizontal abaixo do título
      const titleY2 = doc.y;
      doc.moveTo(margin, titleY2 + 2)
         .lineTo(pageWidth - margin, titleY2 + 2)
         .stroke();

      doc.moveDown(0.5);

      doc.fontSize(9)
         .font('Helvetica');

      // Layout em duas colunas para dados do colaborador
      currentY = doc.y;
      const leftCol = margin;
      const rightCol = margin + (contentWidth / 2);

      doc.text(`NOME: ${employee.name || 'Não informado'}`, leftCol, currentY);
      doc.text(`MATRÍCULA: ${employee.matricula || 'Não informado'}`, rightCol, currentY);
      currentY += 12;

      doc.text(`SETOR: ${employee.setor || 'Não informado'}`, leftCol, currentY);
      doc.text(`FUNÇÃO: ${employee.function?.name || employee.funcao || 'Não informado'}`, rightCol, currentY);
      currentY += 12;

      if (employee.admissao) {
        const admissaoDate = new Date(employee.admissao).toLocaleDateString('pt-BR');
        doc.text(`ADMISSÃO: ${admissaoDate}`, leftCol, currentY);
      }

      // Status do colaborador
      const statusText = employee.status?.toUpperCase() || 'NÃO INFORMADO';
      doc.text(`STATUS: ${statusText}`, rightCol, currentY);

      doc.y = currentY + 20;
      
      // HISTÓRICO DE EPIs - TABELA PROFISSIONAL
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('HISTÓRICO DE EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL',
           margin, doc.y, {
             width: contentWidth,
             align: 'center',
             underline: true
           });

      doc.moveDown(0.8);

      if (!deliveries || deliveries.length === 0) {
        doc.fontSize(10)
           .font('Helvetica-Oblique')
           .text('Nenhum histórico de EPI encontrado.', { align: 'center' });
      } else {
        // Renderizar tabela de EPIs (sem coluna "Próxima Reposição")
        this.renderEPITable(doc, deliveries);
      }
      
      // INFORMAÇÕES DO PROCESSO DIGITAL
      doc.moveDown(1);

      // Caixa de informações do processo digital (alinhada com outros elementos)
      const boxY = doc.y;
      const boxHeight = 50; // Altura aumentada para acomodar o conteúdo
      const boxWidth = contentWidth; // Usar a mesma largura dos outros elementos
      const boxX = margin; // Alinhar com a margem padrão

      // Desenhar caixa com fundo azul claro (respeitando os limites)
      doc.rect(boxX, boxY, boxWidth, boxHeight)
         .fillAndStroke('#E3F2FD', '#2196F3');

      // Título da caixa (respeitando margens internas)
      doc.fontSize(9)
         .font('Helvetica-Bold')
         .fillColor('#1976D2')
         .text('PROCESSO DE CONFIRMAÇÃO DIGITAL', boxX + 5, boxY + 5, {
           width: boxWidth - 10,
           align: 'left'
         });

      // Informações do processo (respeitando largura da caixa com quebra de linha automática)
      doc.fontSize(7)
         .font('Helvetica')
         .fillColor('#1976D2');

      // Primeira linha
      doc.text('✓ Todas as entregas e devoluções são confirmadas digitalmente através de link enviado por e-mail',
               boxX + 5, boxY + 18, { width: boxWidth - 10, align: 'left' });

      // Segunda linha
      doc.text('✓ Cada confirmação gera um código único de rastreabilidade',
               boxX + 5, boxY + 28, { width: boxWidth - 10, align: 'left' });

      // Terceira linha
      doc.text('✓ O sistema registra automaticamente data, hora e IP da confirmação',
               boxX + 5, boxY + 38, { width: boxWidth - 10, align: 'left' });

      doc.y = boxY + boxHeight + 15;
      doc.fillColor('#000000'); // Resetar cor para preto

      // RODAPÉ
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');

      doc.fontSize(8)
         .font('Helvetica-Oblique')
         .text(`Documento gerado automaticamente pelo Sistema SSESMT em ${dateStr} às ${timeStr}`,
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });

      // Finalizar documento
      doc.end();
      
      // Aguardar conclusão
      const pdfBuffer = await pdfPromise;
      
      console.log('✅ PDF simples gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');
      
      return pdfBuffer;
      
    } catch (error) {
      console.error('❌ Erro ao gerar PDF simples:', error);
      throw error;
    }
  }

  /**
   * Renderiza tabela de EPIs com layout profissional centralizado para A4
   * (sem coluna "Próxima Reposição")
   */
  renderEPITable(doc, deliveries) {
    const pageWidth = doc.page.width;
    const margin = 30;
    const contentWidth = pageWidth - (margin * 2);

    // Usar toda a largura disponível para a tabela (alinhada com outros elementos)
    const totalColWidth = contentWidth; // Usar toda a largura disponível

    // Definir larguras das colunas proporcionais à largura total
    const colWidths = {
      description: Math.floor(totalColWidth * 0.20),  // 20% - Descrição do EPI
      ca: Math.floor(totalColWidth * 0.07),          // 7% - C.A.
      protection: Math.floor(totalColWidth * 0.16),   // 16% - Tipo de Proteção
      qty: Math.floor(totalColWidth * 0.06),         // 6% - Qtd
      delivery: Math.floor(totalColWidth * 0.10),    // 10% - Data Entrega
      return: Math.floor(totalColWidth * 0.10),      // 10% - Data Devolução
      validity: Math.floor(totalColWidth * 0.10),    // 10% - Validade
      confirmation: Math.floor(totalColWidth * 0.21) // 21% - Confirmação de Recebimento (aumentado)
    };

    // Ajustar a última coluna para usar exatamente toda a largura
    const calculatedTotal = Object.values(colWidths).reduce((sum, width) => sum + width, 0);
    colWidths.confirmation += (totalColWidth - calculatedTotal);

    console.log(`📊 Tabela usando largura total: ${totalColWidth}px (${contentWidth}px disponível)`);

    // Alinhar tabela com as margens dos outros elementos
    const startX = margin;
    let currentY = doc.y;

    // CABEÇALHO DA TABELA
    doc.fontSize(7)
       .font('Helvetica-Bold');

    // Desenhar bordas do cabeçalho
    doc.rect(startX, currentY, totalColWidth, 18).stroke();

    // Linhas verticais do cabeçalho
    let x = startX;
    Object.values(colWidths).forEach((width, index) => {
      if (index > 0) {
        doc.moveTo(x, currentY).lineTo(x, currentY + 18).stroke();
      }
      x += width;
    });

    // Textos do cabeçalho
    let headerX = startX;
    const headerY = currentY + 5;

    doc.text('Descrição do EPI', headerX + 2, headerY, { width: colWidths.description - 4, align: 'left' });
    headerX += colWidths.description;

    doc.text('C.A.', headerX + 2, headerY, { width: colWidths.ca - 4, align: 'center' });
    headerX += colWidths.ca;

    doc.text('Tipo de Proteção', headerX + 2, headerY, { width: colWidths.protection - 4, align: 'left' });
    headerX += colWidths.protection;

    doc.text('Qtd', headerX + 2, headerY, { width: colWidths.qty - 4, align: 'center' });
    headerX += colWidths.qty;

    doc.text('Data Entrega', headerX + 2, headerY, { width: colWidths.delivery - 4, align: 'center' });
    headerX += colWidths.delivery;

    doc.text('Data Devolução', headerX + 2, headerY, { width: colWidths.return - 4, align: 'center' });
    headerX += colWidths.return;

    doc.text('Validade', headerX + 2, headerY, { width: colWidths.validity - 4, align: 'center' });
    headerX += colWidths.validity;

    doc.text('Confirmação de Recebimento', headerX + 2, headerY, { width: colWidths.confirmation - 4, align: 'center' });

    currentY += 18;

    // LINHAS DE DADOS
    doc.fontSize(6)
       .font('Helvetica');

    deliveries.forEach((delivery, index) => {
      const rowHeight = 20;

      // Verificar se precisa de nova página
      if (currentY + rowHeight > doc.page.height - margin) {
        doc.addPage();
        currentY = margin;
      }

      // Desenhar bordas da linha
      doc.rect(startX, currentY, totalColWidth, rowHeight).stroke();

      // Linhas verticais da linha
      let x = startX;
      Object.values(colWidths).forEach((width, colIndex) => {
        if (colIndex > 0) {
          doc.moveTo(x, currentY).lineTo(x, currentY + rowHeight).stroke();
        }
        x += width;
      });

      // Dados da linha
      let dataX = startX;
      const dataY = currentY + 6;

      // Descrição do EPI
      doc.text(delivery.description || 'EPI não informado', dataX + 2, dataY, {
        width: colWidths.description - 4,
        align: 'left',
        height: rowHeight - 4
      });
      dataX += colWidths.description;

      // C.A.
      doc.text(delivery.equipmentCA || '-', dataX + 2, dataY, {
        width: colWidths.ca - 4,
        align: 'center'
      });
      dataX += colWidths.ca;

      // Tipo de Proteção
      doc.text(delivery.protectionType || 'Não especificado', dataX + 2, dataY, {
        width: colWidths.protection - 4,
        align: 'left',
        height: rowHeight - 4
      });
      dataX += colWidths.protection;

      // Quantidade
      doc.text(delivery.quantity?.toString() || '-', dataX + 2, dataY, {
        width: colWidths.qty - 4,
        align: 'center'
      });
      dataX += colWidths.qty;

      // Data Entrega
      const deliveryDate = this.formatDate(delivery.deliveryDate);
      doc.text(deliveryDate, dataX + 2, dataY, {
        width: colWidths.delivery - 4,
        align: 'center'
      });
      dataX += colWidths.delivery;

      // Data Devolução
      const returnDate = this.formatDate(delivery.returnDate);
      doc.text(returnDate, dataX + 2, dataY, {
        width: colWidths.return - 4,
        align: 'center'
      });
      dataX += colWidths.return;

      // Validade
      const validityDate = this.formatDate(delivery.expirationDate);
      doc.text(validityDate, dataX + 2, dataY, {
        width: colWidths.validity - 4,
        align: 'center'
      });
      dataX += colWidths.validity;

      // Confirmação de Recebimento
      let confirmationText = 'Aguardando Confirmação';
      if (delivery.signature) {
        if (delivery.signature.startsWith('CONF-')) {
          confirmationText = delivery.signature;
        } else {
          confirmationText = 'Assinatura Registrada';
        }
      }

      // Usar fonte menor para códigos de confirmação longos
      const isConfirmationCode = confirmationText.startsWith('CONF-');
      if (isConfirmationCode) {
        doc.fontSize(5); // Fonte menor para códigos
      }

      doc.text(confirmationText, dataX + 2, dataY + 1, {
        width: colWidths.confirmation - 4,
        align: 'center',
        height: rowHeight - 2
      });

      // Resetar fonte para próxima linha
      if (isConfirmationCode) {
        doc.fontSize(6);
      }

      currentY += rowHeight;
    });

    // Atualizar posição Y do documento
    doc.y = currentY + 10;
  }

  /**
   * Formatar data para exibição
   */
  formatDate(dateString) {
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
  }
}

// Instância singleton
const simplePdfService = new SimplePDFService();

module.exports = simplePdfService;
