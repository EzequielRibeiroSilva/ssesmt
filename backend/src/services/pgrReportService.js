const PDFDocument = require('pdfkit');
const PGRAlertService = require('./pgrAlertService');

class PGRReportService {

  /**
   * Gerar relatório de PGR por período
   * @param {string} companyId - ID da empresa
   * @param {string} startDate - Data de início (YYYY-MM-DD)
   * @param {string} endDate - Data de fim (YYYY-MM-DD)
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Dados dos PGRs agrupados
   */
  async getPGRScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📊 [PGR REPORT] Buscando cronograma de PGR por período:', { companyId, startDate, endDate, unitId });

      const start = new Date(startDate);
      const end = new Date(endDate);
      
      // Validar datas
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Formato de data inválido');
      }

      // Buscar cronograma de PGR
      const pgrSchedule = await PGRAlertService.getPGRScheduleByPeriod(companyId, startDate, endDate, unitId);
      
      const summary = {
        totalPrograms: pgrSchedule.length,
        uniqueUnits: new Set(pgrSchedule.map(pgr => pgr.unitId)).size,
        byPriority: {},
        byDate: {}
      };

      // Agrupar por prioridade
      pgrSchedule.forEach(pgr => {
        const priority = pgr.priority || 'medium';
        summary.byPriority[priority] = (summary.byPriority[priority] || 0) + 1;
      });

      // Agrupar por data
      const byDate = this.groupPGRByDate(pgrSchedule);
      summary.byDate = byDate;

      // Agrupar por tipo de alerta
      const byAlertType = this.groupPGRByAlertType(pgrSchedule);

      console.log(`📊 [PGR REPORT] Encontrados ${summary.totalPrograms} programas PGR no período`);

      return {
        summary,
        byDate,
        byAlertType,
        allPGRs: pgrSchedule.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      };

    } catch (error) {
      console.error('❌ [PGR REPORT] Erro ao buscar cronograma de PGR:', error);
      throw error;
    }
  }

  /**
   * Agrupar PGRs por data
   */
  groupPGRByDate(pgrs) {
    const grouped = {};
    
    pgrs.forEach(pgr => {
      const dateKey = new Date(pgr.dueDate).toISOString().split('T')[0];
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          date: dateKey,
          pgrs: [],
          count: 0,
          units: new Set()
        };
      }
      
      grouped[dateKey].pgrs.push(pgr);
      grouped[dateKey].count++;
      grouped[dateKey].units.add(pgr.unitId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueUnits = group.units.size;
      delete group.units;
    });

    return Object.values(grouped).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  /**
   * Agrupar PGRs por tipo de alerta
   */
  groupPGRByAlertType(pgrs) {
    const grouped = {};
    
    pgrs.forEach(pgr => {
      const alertType = pgr.subType || 'validade';
      
      if (!grouped[alertType]) {
        grouped[alertType] = {
          type: alertType,
          pgrs: [],
          count: 0,
          units: new Set()
        };
      }
      
      grouped[alertType].pgrs.push(pgr);
      grouped[alertType].count++;
      grouped[alertType].units.add(pgr.unitId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueUnits = group.units.size;
      delete group.units;
    });

    return Object.values(grouped).sort((a, b) => b.count - a.count);
  }

  /**
   * Gerar PDF profissional do cronograma de PGR
   */
  async generatePGRSchedulePDF(pgrData, filters = {}) {
    try {
      console.log('📄 [PGR REPORT] Gerando PDF do cronograma de PGR...');

      // Processar dados para resumo
      const pgrSummary = this.processPGRSummary(pgrData);
      const pgrsList = this.processPGRsList(pgrData);

      // Criar novo documento PDF
      const doc = new PDFDocument({
        size: 'A4',
        margin: 30,
        bufferPages: true
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));

      // Configurações de layout
      const margin = 30;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - (margin * 2);

      // CABEÇALHO
      this.drawPGRHeader(doc, margin, contentWidth, filters);

      // RESUMO DE PROGRAMAS PGR
      this.drawPGRSummary(doc, pgrSummary, margin, contentWidth);

      // LISTA DETALHADA POR DATA
      if (pgrsList.length > 0) {
        doc.addPage();
        this.drawPGRsList(doc, pgrsList, margin, contentWidth);
      }

      // RODAPÉ
      this.drawFooter(doc, margin, contentWidth);

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ [PGR REPORT] PDF gerado com sucesso');
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('❌ [PGR REPORT] Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Desenhar cabeçalho do PDF de PGR
   */
  drawPGRHeader(doc, margin, contentWidth, filters) {
    // Título principal
    doc.fontSize(18)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DE PROGRAMAS PGR - SSESMT', margin, margin, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Subtítulo
    doc.fontSize(14)
       .font('Helvetica')
       .fillColor('#666666')
       .text('Programa de Gerenciamento de Riscos', margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Período
    const startDate = filters.startDate ? new Date(filters.startDate).toLocaleDateString('pt-BR') : 'N/A';
    const endDate = filters.endDate ? new Date(filters.endDate).toLocaleDateString('pt-BR') : 'N/A';
    
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#666666')
       .text(`Período: ${startDate} a ${endDate}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.3);

    // Data de geração
    doc.fontSize(10)
       .text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(1);

    // Linha horizontal
    doc.moveTo(margin, doc.y)
       .lineTo(doc.page.width - margin, doc.y)
       .stroke('#1D493C');

    doc.moveDown(1);
  }

  /**
   * Desenhar resumo de programas PGR
   */
  drawPGRSummary(doc, summary, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('RESUMO DE PROGRAMAS PGR', margin, doc.y);

    doc.moveDown(0.5);

    // Estatísticas gerais
    this.drawPGRStats(doc, summary, margin, contentWidth);

    // Tabela de resumo por tipo
    if (summary.items && summary.items.length > 0) {
      doc.moveDown(1);
      this.drawPGRSummaryTable(doc, summary.items, margin, contentWidth);
    } else {
      doc.moveDown(0.5);
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#666666')
         .text('Nenhum programa PGR encontrado para o período selecionado.', margin, doc.y, {
           width: contentWidth,
           align: 'center'
         });
    }

    // Total destacado
    doc.moveDown(1);
    const totalBoxY = doc.y;
    const totalBoxHeight = 25;

    doc.rect(margin, totalBoxY, contentWidth, totalBoxHeight)
       .fillAndStroke('#f0f0f0', '#333333');

    doc.fillColor('#000000')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text(`TOTAL: ${summary.totalPrograms} programas em ${summary.uniqueUnits} unidades`,
         margin, totalBoxY + 8, {
           width: contentWidth,
           align: 'center'
         });

    doc.moveDown(2);
  }

  /**
   * Desenhar estatísticas gerais de PGR
   */
  drawPGRStats(doc, summary, margin, contentWidth) {
    const statsBoxHeight = 60;
    const statsY = doc.y;

    // Caixa de estatísticas
    doc.rect(margin, statsY, contentWidth, statsBoxHeight)
       .fillAndStroke('#f8f9fa', '#dee2e6');

    // Estatísticas em colunas
    const colWidth = contentWidth / 3;
    
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#1D493C');

    // Total de programas
    doc.text('TOTAL DE PROGRAMAS', margin + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.totalPrograms.toString(), margin + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    // Unidades envolvidas
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('UNIDADES', margin + colWidth + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.uniqueUnits.toString(), margin + colWidth + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    // Média por mês
    const avgPerMonth = summary.totalPrograms > 0 ? Math.ceil(summary.totalPrograms / 4) : 0;
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('MÉDIA/MÊS', margin + (colWidth * 2) + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(`~${avgPerMonth}`, margin + (colWidth * 2) + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    doc.y = statsY + statsBoxHeight + 10;
  }

  /**
   * Desenhar tabela de resumo de PGR
   */
  drawPGRSummaryTable(doc, items, startX, contentWidth) {
    const colWidths = {
      type: contentWidth * 0.3,
      description: contentWidth * 0.4,
      quantity: contentWidth * 0.15,
      units: contentWidth * 0.15
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho
    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(startX, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#333333');

    doc.fillColor('#000000')
       .text('TIPO', startX + 5, currentY + 6)
       .text('DESCRIÇÃO', startX + colWidths.type + 5, currentY + 6)
       .text('PROGRAMAS', startX + colWidths.type + colWidths.description + 5, currentY + 6)
       .text('UNIDADES', startX + colWidths.type + colWidths.description + colWidths.quantity + 5, currentY + 6);

    currentY += rowHeight;

    // Dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#cccccc');

      doc.fillColor('#000000')
         .text(item.type.toUpperCase(), startX + 5, currentY + 6, { width: colWidths.type - 10 })
         .text(item.description, startX + colWidths.type + 5, currentY + 6, { width: colWidths.description - 10 })
         .text(item.quantity.toString(), startX + colWidths.type + colWidths.description + 5, currentY + 6, { width: colWidths.quantity - 10, align: 'center' })
         .text(item.units.toString(), startX + colWidths.type + colWidths.description + colWidths.quantity + 5, currentY + 6, { width: colWidths.units - 10, align: 'center' });

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Processar dados para resumo de PGR
   */
  processPGRSummary(data) {
    if (!data || !data.byAlertType) return { items: [], totalPrograms: 0, uniqueUnits: 0 };

    const items = data.byAlertType.map(typeGroup => ({
      type: typeGroup.type,
      description: this.getPGRTypeDescription(typeGroup.type),
      quantity: typeGroup.count,
      units: typeGroup.uniqueUnits
    }));

    return {
      items,
      totalPrograms: data.summary.totalPrograms,
      uniqueUnits: data.summary.uniqueUnits
    };
  }

  /**
   * Processar lista de PGRs
   */
  processPGRsList(data) {
    if (!data || !data.byDate) return [];
    return data.byDate;
  }

  /**
   * Obter descrição do tipo de PGR
   */
  getPGRTypeDescription(type) {
    const descriptions = {
      'validade': 'Vencimento do Programa',
      'revisao': 'Revisão Programada'
    };

    return descriptions[type] || type;
  }

  /**
   * Desenhar lista detalhada de PGRs
   */
  drawPGRsList(doc, pgrsList, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DETALHADO POR DATA', margin, doc.y);

    doc.moveDown(1);

    pgrsList.forEach(dateGroup => {
      // Verificar se precisa de nova página
      if (doc.y > doc.page.height - 150) {
        doc.addPage();
      }

      // Data
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#1D493C')
         .text(`📅 ${new Date(dateGroup.date).toLocaleDateString('pt-BR')} (${dateGroup.count} programas - ${dateGroup.uniqueUnits} unidades)`, margin, doc.y);

      doc.moveDown(0.5);

      // PGRs da data
      dateGroup.pgrs.forEach(pgr => {
        const priorityIcon = this.getPriorityIcon(pgr.priority);
        const alertTypeDesc = this.getPGRTypeDescription(pgr.subType);

        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#333333')
           .text(`${priorityIcon} PGR ${pgr.identificador} (${pgr.unitName})`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        doc.fontSize(9)
           .fillColor('#666666')
           .text(`   ${alertTypeDesc} - ${pgr.responsavelTecnico || 'Responsável não informado'} (${pgr.cargoResponsavel || 'Cargo não informado'})`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        doc.moveDown(0.4);
      });

      doc.moveDown(0.5);
    });
  }

  /**
   * Obter ícone da prioridade
   */
  getPriorityIcon(priority) {
    const icons = {
      'critical': '🔴',
      'high': '🟠',
      'medium': '🟡',
      'low': '🟢'
    };

    return icons[priority] || '⚪';
  }

  /**
   * Desenhar rodapé
   */
  drawFooter(doc, margin, contentWidth) {
    const footerY = doc.page.height - 50;

    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#666666')
       .text('Sistema SSESMT - Segurança e Saúde no Trabalho', margin, footerY, {
         width: contentWidth,
         align: 'center'
       });
  }
}

module.exports = new PGRReportService();
