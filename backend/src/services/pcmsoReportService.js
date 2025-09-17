const PDFDocument = require('pdfkit');
const PCMSOAlertService = require('./pcmsoAlertService');

class PCMSOReportService {

  /**
   * Gerar relatório de PCMSO por período
   * @param {string} companyId - ID da empresa
   * @param {string} startDate - Data de início (YYYY-MM-DD)
   * @param {string} endDate - Data de fim (YYYY-MM-DD)
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Dados dos PCMSOs agrupados
   */
  async getPCMSOScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📊 [PCMSO REPORT] Buscando cronograma de PCMSO por período:', { companyId, startDate, endDate, unitId });

      const start = new Date(startDate);
      const end = new Date(endDate);
      
      // Validar datas
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Formato de data inválido');
      }

      // Buscar cronograma de PCMSO
      const pcmsoSchedule = await PCMSOAlertService.getPCMSOScheduleByPeriod(companyId, startDate, endDate, unitId);
      
      const summary = {
        totalPrograms: pcmsoSchedule.length,
        uniqueUnits: new Set(pcmsoSchedule.map(pcmso => pcmso.unitId)).size,
        byPriority: {},
        byDate: {}
      };

      // Agrupar por prioridade
      pcmsoSchedule.forEach(pcmso => {
        const priority = pcmso.priority || 'medium';
        summary.byPriority[priority] = (summary.byPriority[priority] || 0) + 1;
      });

      // Agrupar por data
      const byDate = this.groupPCMSOByDate(pcmsoSchedule);
      summary.byDate = byDate;

      // Agrupar por tipo de alerta
      const byAlertType = this.groupPCMSOByAlertType(pcmsoSchedule);

      console.log(`📊 [PCMSO REPORT] Encontrados ${summary.totalPrograms} programas PCMSO no período`);

      return {
        summary,
        byDate,
        byAlertType,
        allPCMSOs: pcmsoSchedule.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      };

    } catch (error) {
      console.error('❌ [PCMSO REPORT] Erro ao buscar cronograma de PCMSO:', error);
      throw error;
    }
  }

  /**
   * Agrupar PCMSOs por data
   */
  groupPCMSOByDate(pcmsos) {
    const grouped = {};
    
    pcmsos.forEach(pcmso => {
      const dateKey = new Date(pcmso.dueDate).toISOString().split('T')[0];
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          date: dateKey,
          pcmsos: [],
          count: 0,
          units: new Set()
        };
      }
      
      grouped[dateKey].pcmsos.push(pcmso);
      grouped[dateKey].count++;
      grouped[dateKey].units.add(pcmso.unitId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueUnits = group.units.size;
      delete group.units;
    });

    return Object.values(grouped).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  /**
   * Agrupar PCMSOs por tipo de alerta
   */
  groupPCMSOByAlertType(pcmsos) {
    const grouped = {};
    
    pcmsos.forEach(pcmso => {
      const alertType = pcmso.subType || 'validade';
      
      if (!grouped[alertType]) {
        grouped[alertType] = {
          type: alertType,
          pcmsos: [],
          count: 0,
          units: new Set()
        };
      }
      
      grouped[alertType].pcmsos.push(pcmso);
      grouped[alertType].count++;
      grouped[alertType].units.add(pcmso.unitId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueUnits = group.units.size;
      delete group.units;
    });

    return Object.values(grouped).sort((a, b) => b.count - a.count);
  }

  /**
   * Gerar PDF profissional do cronograma de PCMSO
   */
  async generatePCMSOSchedulePDF(pcmsoData, filters = {}) {
    try {
      console.log('📄 [PCMSO REPORT] Gerando PDF do cronograma de PCMSO...');

      // Processar dados para resumo
      const pcmsoSummary = this.processPCMSOSummary(pcmsoData);
      const pcmsosList = this.processPCMSOsList(pcmsoData);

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
      this.drawPCMSOHeader(doc, margin, contentWidth, filters);

      // RESUMO DE PROGRAMAS PCMSO
      this.drawPCMSOSummary(doc, pcmsoSummary, margin, contentWidth);

      // LISTA DETALHADA POR DATA
      if (pcmsosList.length > 0) {
        doc.addPage();
        this.drawPCMSOsList(doc, pcmsosList, margin, contentWidth);
      }

      // RODAPÉ
      this.drawFooter(doc, margin, contentWidth);

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ [PCMSO REPORT] PDF gerado com sucesso');
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('❌ [PCMSO REPORT] Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Desenhar cabeçalho do PDF de PCMSO
   */
  drawPCMSOHeader(doc, margin, contentWidth, filters) {
    // Título principal
    doc.fontSize(18)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DE PROGRAMAS PCMSO - SSESMT', margin, margin, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Subtítulo
    doc.fontSize(14)
       .font('Helvetica')
       .fillColor('#666666')
       .text('Programa de Controle Médico de Saúde Ocupacional', margin, doc.y, {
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
   * Desenhar resumo de programas PCMSO
   */
  drawPCMSOSummary(doc, summary, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('RESUMO DE PROGRAMAS PCMSO', margin, doc.y);

    doc.moveDown(0.5);

    // Estatísticas gerais
    this.drawPCMSOStats(doc, summary, margin, contentWidth);

    // Tabela de resumo por tipo
    if (summary.items && summary.items.length > 0) {
      doc.moveDown(1);
      this.drawPCMSOSummaryTable(doc, summary.items, margin, contentWidth);
    } else {
      doc.moveDown(0.5);
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#666666')
         .text('Nenhum programa PCMSO encontrado para o período selecionado.', margin, doc.y, {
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
   * Desenhar estatísticas gerais de PCMSO
   */
  drawPCMSOStats(doc, summary, margin, contentWidth) {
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
   * Desenhar tabela de resumo de PCMSO
   */
  drawPCMSOSummaryTable(doc, items, startX, contentWidth) {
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
   * Processar dados para resumo de PCMSO
   */
  processPCMSOSummary(data) {
    if (!data || !data.byAlertType) return { items: [], totalPrograms: 0, uniqueUnits: 0 };

    const items = data.byAlertType.map(typeGroup => ({
      type: typeGroup.type,
      description: this.getPCMSOTypeDescription(typeGroup.type),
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
   * Processar lista de PCMSOs
   */
  processPCMSOsList(data) {
    if (!data || !data.byDate) return [];
    return data.byDate;
  }

  /**
   * Obter descrição do tipo de PCMSO
   */
  getPCMSOTypeDescription(type) {
    const descriptions = {
      'validade': 'Vencimento do Programa',
      'revisao': 'Revisão Programada'
    };

    return descriptions[type] || type;
  }

  /**
   * Desenhar lista detalhada de PCMSOs
   */
  drawPCMSOsList(doc, pcmsosList, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DETALHADO POR DATA', margin, doc.y);

    doc.moveDown(1);

    pcmsosList.forEach(dateGroup => {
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

      // PCMSOs da data
      dateGroup.pcmsos.forEach(pcmso => {
        const priorityIcon = this.getPriorityIcon(pcmso.priority);
        const alertTypeDesc = this.getPCMSOTypeDescription(pcmso.subType);

        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#333333')
           .text(`${priorityIcon} PCMSO ${pcmso.identificador} (${pcmso.unitName})`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        doc.fontSize(9)
           .fillColor('#666666')
           .text(`   ${alertTypeDesc} - ${pcmso.responsavelTecnico || 'Responsável não informado'} (${pcmso.cargoResponsavel || 'Cargo não informado'})`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        if (pcmso.pgrIdentificador) {
          doc.text(`   Vinculado ao PGR: ${pcmso.pgrIdentificador}`, margin + 10, doc.y, {
            width: contentWidth - 20
          });
        }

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

module.exports = new PCMSOReportService();
