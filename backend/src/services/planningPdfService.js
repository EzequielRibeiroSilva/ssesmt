const PDFDocument = require('pdfkit');

class PlanningPDFService {

  /**
   * Gera PDF profissional do planejamento de EPIs
   */
  async generatePlanningPDF(planningData, filters = {}) {
    try {
      console.log('📄 Gerando PDF do planejamento de EPIs...');

      // Processar dados para resumo de EPIs
      const epiSummary = this.processEpiSummary(planningData);
      const collaboratorsList = this.processCollaboratorsList(planningData);

      // Criar novo documento PDF com configurações A4 otimizadas
      const doc = new PDFDocument({
        size: 'A4',
        margin: 30,
        bufferPages: true
      });

      // Definir dimensões da página A4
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
      
      // CABEÇALHO
      doc.fontSize(16)
         .font('Helvetica-Bold')
         .text('PLANEJAMENTO DE REPOSIÇÃO DE EPIs',
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });

      doc.moveDown(0.3);

      doc.fontSize(11)
         .font('Helvetica')
         .text('Lista de Equipamentos de Proteção Individual para Organização e Compra',
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });
      
      // Data e hora de geração
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');

      doc.fontSize(9)
         .font('Helvetica')
         .text(`Gerado em: ${dateStr} às ${timeStr}`,
           margin, doc.y, {
             width: contentWidth,
             align: 'center'
           });

      // Período de referência
      if (filters.startDate && filters.endDate) {
        const startDateFormatted = new Date(filters.startDate).toLocaleDateString('pt-BR');
        const endDateFormatted = new Date(filters.endDate).toLocaleDateString('pt-BR');

        doc.fontSize(10)
           .font('Helvetica-Bold')
           .text(`Período de referência: ${startDateFormatted} a ${endDateFormatted}`,
             margin, doc.y + 5, {
               width: contentWidth,
               align: 'center'
             });
      }
      
      doc.moveDown(1.5);
      
      // ESTATÍSTICAS GERAIS
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('RESUMO GERAL', margin, doc.y);

      // Linha horizontal
      const titleY1 = doc.y;
      doc.moveTo(margin, titleY1 + 2)
         .lineTo(pageWidth - margin, titleY1 + 2)
         .stroke();

      doc.moveDown(0.5);

      // Estatísticas em três colunas
      const col1X = margin;
      const col2X = margin + (contentWidth / 3);
      const col3X = margin + (2 * contentWidth / 3);
      const statsY = doc.y;

      doc.fontSize(10)
         .font('Helvetica-Bold');

      doc.text('TOTAL DE EPIs', col1X, statsY);
      doc.text('TIPOS DIFERENTES', col2X, statsY);
      doc.text('COLABORADORES', col3X, statsY);

      doc.fontSize(18)
         .font('Helvetica-Bold');

      doc.text(epiSummary.totalItems.toString(), col1X, statsY + 15);
      doc.text(epiSummary.items.length.toString(), col2X, statsY + 15);
      doc.text(collaboratorsList.length.toString(), col3X, statsY + 15);

      doc.y = statsY + 50;

      // RESUMO DE EPIs NECESSÁRIOS
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('RESUMO DE EPIs NECESSÁRIOS', margin, doc.y);

      // Linha horizontal
      const titleY2 = doc.y;
      doc.moveTo(margin, titleY2 + 2)
         .lineTo(pageWidth - margin, titleY2 + 2)
         .stroke();

      doc.moveDown(0.5);

      // Lista de EPIs em formato tabular
      this.drawEpiSummaryTable(doc, epiSummary.items, margin, contentWidth);

      // TOTAL DESTACADO
      doc.moveDown(1);
      const totalBoxY = doc.y;
      const totalBoxHeight = 25;

      // Caixa do total
      doc.rect(margin, totalBoxY, contentWidth, totalBoxHeight)
         .fillAndStroke('#f0f0f0', '#333333');

      doc.fillColor('#000000')
         .fontSize(14)
         .font('Helvetica-Bold')
         .text(`TOTAL GERAL: ${epiSummary.totalItems} EPIs`,
           margin, totalBoxY + 8, {
             width: contentWidth,
             align: 'center'
           });

      doc.y = totalBoxY + totalBoxHeight + 20;

      // LISTA DE COLABORADORES
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('LISTA DETALHADA DE COLABORADORES', margin, doc.y);

      // Linha horizontal
      const titleY3 = doc.y;
      doc.moveTo(margin, titleY3 + 2)
         .lineTo(pageWidth - margin, titleY3 + 2)
         .stroke();

      doc.moveDown(0.5);

      // Tabela de colaboradores
      this.drawCollaboratorsTable(doc, collaboratorsList, margin, contentWidth);

      // RODAPÉ
      doc.fontSize(8)
         .font('Helvetica-Oblique')
         .text(`Documento gerado automaticamente pelo Sistema SSESMT em ${dateStr} às ${timeStr}`,
           margin, doc.page.height - 50, {
             width: contentWidth,
             align: 'center'
           });

      // Finalizar documento
      doc.end();
      
      // Aguardar conclusão
      const pdfBuffer = await pdfPromise;
      
      console.log('✅ PDF do planejamento gerado com sucesso, tamanho:', pdfBuffer.length, 'bytes');
      
      return pdfBuffer;
      
    } catch (error) {
      console.error('❌ Erro ao gerar PDF do planejamento:', error);
      throw error;
    }
  }

  /**
   * Processar dados para resumo de EPIs
   */
  processEpiSummary(data) {
    if (!data || !data.byDate) return { items: [], totalItems: 0 };
    
    const epiCount = {};
    let totalItems = 0;
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        const epiKey = replacement.equipmentDescription;
        
        if (!epiCount[epiKey]) {
          epiCount[epiKey] = {
            description: replacement.equipmentDescription,
            ca: replacement.equipmentCA,
            quantity: 0
          };
        }
        
        epiCount[epiKey].quantity += replacement.quantity;
        totalItems += replacement.quantity;
      });
    });
    
    return {
      items: Object.values(epiCount).sort((a, b) => b.quantity - a.quantity),
      totalItems
    };
  }

  /**
   * Processar lista de colaboradores
   */
  processCollaboratorsList(data) {
    if (!data || !data.byDate) return [];
    
    const allReplacements = [];
    
    data.byDate.forEach(dateGroup => {
      dateGroup.replacements.forEach(replacement => {
        allReplacements.push({
          ...replacement,
          date: dateGroup.date
        });
      });
    });
    
    return allReplacements.sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  /**
   * Desenhar tabela de resumo de EPIs
   */
  drawEpiSummaryTable(doc, items, startX, contentWidth) {
    const colWidths = {
      description: contentWidth * 0.5,
      ca: contentWidth * 0.25,
      quantity: contentWidth * 0.25
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho da tabela
    doc.fontSize(9)
       .font('Helvetica-Bold');

    // Desenhar cabeçalho
    doc.rect(startX, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#333333');

    doc.fillColor('#000000')
       .text('DESCRIÇÃO DO EPI', startX + 5, currentY + 6)
       .text('C.A.', startX + colWidths.description + 5, currentY + 6)
       .text('QTD', startX + colWidths.description + colWidths.ca + 5, currentY + 6);

    currentY += rowHeight;

    // Linhas dos dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      // Verificar se precisa de nova página
      if (currentY + rowHeight > doc.page.height - 100) {
        doc.addPage();
        currentY = 50;
      }

      // Cor alternada para as linhas
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';
      
      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#cccccc');

      doc.fillColor('#000000')
         .text(item.description, startX + 5, currentY + 6, {
           width: colWidths.description - 10,
           height: rowHeight - 6
         })
         .text(item.ca, startX + colWidths.description + 5, currentY + 6)
         .text(item.quantity.toString(), startX + colWidths.description + colWidths.ca + 5, currentY + 6);

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Desenhar tabela de colaboradores
   */
  drawCollaboratorsTable(doc, collaborators, startX, contentWidth) {
    const colWidths = {
      name: contentWidth * 0.18,
      matricula: contentWidth * 0.08,
      sector: contentWidth * 0.12,
      unit: contentWidth * 0.12,
      epi: contentWidth * 0.22,
      ca: contentWidth * 0.08,
      quantity: contentWidth * 0.06,
      venc: contentWidth * 0.14
    };

    let currentY = doc.y;
    const rowHeight = 18;

    // Cabeçalho da tabela
    doc.fontSize(8)
       .font('Helvetica-Bold');

    // Desenhar cabeçalho
    doc.rect(startX, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#333333');

    doc.fillColor('#000000');
    let headerX = startX;
    
    doc.text('COLABORADOR', headerX + 2, currentY + 5, { width: colWidths.name - 4 });
    headerX += colWidths.name;
    
    doc.text('MAT.', headerX + 2, currentY + 5, { width: colWidths.matricula - 4 });
    headerX += colWidths.matricula;
    
    doc.text('SETOR', headerX + 2, currentY + 5, { width: colWidths.sector - 4 });
    headerX += colWidths.sector;
    
    doc.text('UNIDADE', headerX + 2, currentY + 5, { width: colWidths.unit - 4 });
    headerX += colWidths.unit;
    
    doc.text('EPI', headerX + 2, currentY + 5, { width: colWidths.epi - 4 });
    headerX += colWidths.epi;
    
    doc.text('C.A.', headerX + 2, currentY + 5, { width: colWidths.ca - 4 });
    headerX += colWidths.ca;

    doc.text('QTD', headerX + 2, currentY + 5, { width: colWidths.quantity - 4 });
    headerX += colWidths.quantity;

    doc.text('REPOSIÇÃO', headerX + 2, currentY + 5, { width: colWidths.venc - 4 });

    currentY += rowHeight;

    // Linhas dos dados
    doc.font('Helvetica');
    collaborators.forEach((collab, index) => {
      // Verificar se precisa de nova página
      if (currentY + rowHeight > doc.page.height - 100) {
        doc.addPage();
        currentY = 50;
      }

      // Cor alternada para as linhas
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';
      
      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#cccccc');

      doc.fillColor('#000000');
      let dataX = startX;
      
      doc.text(collab.employeeName, dataX + 2, currentY + 4, { width: colWidths.name - 4 });
      dataX += colWidths.name;
      
      doc.text(collab.employeeMatricula, dataX + 2, currentY + 4, { width: colWidths.matricula - 4 });
      dataX += colWidths.matricula;
      
      doc.text(collab.sector || '-', dataX + 2, currentY + 4, { width: colWidths.sector - 4 });
      dataX += colWidths.sector;
      
      doc.text(collab.unitName, dataX + 2, currentY + 4, { width: colWidths.unit - 4 });
      dataX += colWidths.unit;
      
      doc.text(collab.equipmentDescription, dataX + 2, currentY + 4, { width: colWidths.epi - 4 });
      dataX += colWidths.epi;
      
      doc.text(collab.equipmentCA, dataX + 2, currentY + 4, { width: colWidths.ca - 4 });
      dataX += colWidths.ca;

      doc.text(collab.quantity.toString(), dataX + 2, currentY + 4, { width: colWidths.quantity - 4 });
      dataX += colWidths.quantity;

      // Data de vencimento formatada
      const vencimentoFormatted = collab.nextReplacement ?
        new Date(collab.nextReplacement).toLocaleDateString('pt-BR') : '-';
      doc.text(vencimentoFormatted, dataX + 2, currentY + 4, { width: colWidths.venc - 4 });

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Formatar data
   */
  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('pt-BR');
  }
}

module.exports = new PlanningPDFService();
