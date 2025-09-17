const PDFDocument = require('pdfkit');
const ASOAlertService = require('./asoAlertService');

class ASOReportService {

  /**
   * Gerar relatório de ASO por período
   * @param {string} companyId - ID da empresa
   * @param {string} startDate - Data de início (YYYY-MM-DD)
   * @param {string} endDate - Data de fim (YYYY-MM-DD)
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Object} Dados dos ASOs agrupados
   */
  async getASOScheduleByPeriod(companyId, startDate, endDate, unitId = null) {
    try {
      console.log('📊 [ASO REPORT] Buscando cronograma de ASO por período:', { companyId, startDate, endDate, unitId });

      const start = new Date(startDate);
      const end = new Date(endDate);

      // Validar datas
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Formato de data inválido');
      }

      // Buscar cronograma de ASO
      const asoSchedule = await ASOAlertService.getASOScheduleByPeriod(companyId, startDate, endDate, unitId);

      const summary = {
        totalExams: asoSchedule.length,
        uniqueEmployees: new Set(asoSchedule.map(aso => aso.employeeId)).size,
        byPriority: {},
        byDate: {}
      };

      // Agrupar por prioridade
      asoSchedule.forEach(aso => {
        const priority = aso.priority || 'medium';
        summary.byPriority[priority] = (summary.byPriority[priority] || 0) + 1;
      });

      // Agrupar por data
      const byDate = this.groupASOByDate(asoSchedule);
      summary.byDate = byDate;

      // Agrupar por tipo de exame
      const byExamType = this.groupASOByExamType(asoSchedule);

      console.log(`📊 [ASO REPORT] Encontrados ${summary.totalExams} exames ASO no período`);

      return {
        summary,
        byDate,
        byExamType,
        allASOs: asoSchedule.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      };

    } catch (error) {
      console.error('❌ [ASO REPORT] Erro ao buscar cronograma de ASO:', error);
      throw error;
    }
  }

  /**
   * Agrupar ASOs por data
   */
  groupASOByDate(asos) {
    const grouped = {};

    asos.forEach(aso => {
      const dateKey = new Date(aso.dueDate).toISOString().split('T')[0];

      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          date: dateKey,
          asos: [],
          count: 0,
          employees: new Set()
        };
      }

      grouped[dateKey].asos.push(aso);
      grouped[dateKey].count++;
      grouped[dateKey].employees.add(aso.employeeId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueEmployees = group.employees.size;
      delete group.employees;
    });

    return Object.values(grouped).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  /**
   * Agrupar ASOs por tipo de exame
   */
  groupASOByExamType(asos) {
    const grouped = {};

    asos.forEach(aso => {
      const examType = aso.tipoASO || 'Não especificado';

      if (!grouped[examType]) {
        grouped[examType] = {
          type: examType,
          asos: [],
          count: 0,
          employees: new Set()
        };
      }

      grouped[examType].asos.push(aso);
      grouped[examType].count++;
      grouped[examType].employees.add(aso.employeeId);
    });

    // Converter Set para número
    Object.values(grouped).forEach(group => {
      group.uniqueEmployees = group.employees.size;
      delete group.employees;
    });

    return Object.values(grouped).sort((a, b) => b.count - a.count);
  }

  /**
   * Gerar PDF profissional do cronograma de ASO
   */
  async generateASOSchedulePDF(asoData, filters = {}) {
    try {
      console.log('📄 [ASO REPORT] Gerando PDF do cronograma de ASO...');

      // Processar dados para resumo
      const asoSummary = this.processASOSummary(asoData);
      const asosList = this.processASOsList(asoData);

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
      this.drawASOHeader(doc, margin, contentWidth, filters);

      // RESUMO DE EXAMES ASO
      this.drawASOSummary(doc, asoSummary, margin, contentWidth);

      // LISTA DETALHADA POR DATA
      if (asosList.length > 0) {
        doc.addPage();
        this.drawASOsList(doc, asosList, margin, contentWidth);
      }

      // RODAPÉ
      this.drawFooter(doc, margin, contentWidth);

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ [ASO REPORT] PDF gerado com sucesso');
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('❌ [ASO REPORT] Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Desenhar cabeçalho do PDF de ASO
   */
  drawASOHeader(doc, margin, contentWidth, filters) {
    // Título principal
    doc.fontSize(18)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DE EXAMES ASO - SSESMT', margin, margin, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Subtítulo
    doc.fontSize(14)
       .font('Helvetica')
       .fillColor('#666666')
       .text('Atestado de Saúde Ocupacional', margin, doc.y, {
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
   * Desenhar resumo de exames ASO
   */
  drawASOSummary(doc, summary, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('RESUMO DE EXAMES ASO', margin, doc.y);

    doc.moveDown(0.5);

    // Estatísticas gerais
    this.drawASOStats(doc, summary, margin, contentWidth);

    // Tabela de resumo por tipo
    if (summary.items && summary.items.length > 0) {
      doc.moveDown(1);
      this.drawASOSummaryTable(doc, summary.items, margin, contentWidth);
    } else {
      doc.moveDown(0.5);
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#666666')
         .text('Nenhum exame ASO encontrado para o período selecionado.', margin, doc.y, {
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
       .text(`TOTAL: ${summary.totalExams} exames para ${summary.uniqueEmployees} colaboradores`,
         margin, totalBoxY + 8, {
           width: contentWidth,
           align: 'center'
         });

    doc.moveDown(2);
  }

  /**
   * Desenhar tabela de resumo
   */
  drawSummaryTable(doc, items, startX, contentWidth) {
    const colWidths = {
      type: contentWidth * 0.4,
      description: contentWidth * 0.4,
      quantity: contentWidth * 0.2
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
       .text('QTD', startX + colWidths.type + colWidths.description + 5, currentY + 6);

    currentY += rowHeight;

    // Dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';
      
      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#cccccc');

      doc.fillColor('#000000')
         .text(item.type.toUpperCase(), startX + 5, currentY + 6)
         .text(item.description, startX + colWidths.type + 5, currentY + 6, {
           width: colWidths.description - 10
         })
         .text(item.quantity.toString(), startX + colWidths.type + colWidths.description + 5, currentY + 6);

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Desenhar estatísticas gerais de ASO
   */
  drawASOStats(doc, summary, margin, contentWidth) {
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

    // Total de exames
    doc.text('TOTAL DE EXAMES', margin + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.totalExams.toString(), margin + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    // Colaboradores únicos
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('COLABORADORES', margin + colWidth + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.uniqueEmployees.toString(), margin + colWidth + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    // Período médio
    const avgDays = summary.totalExams > 0 ? Math.round(30 / (summary.totalExams / 30)) : 0;
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('MÉDIA/MÊS', margin + (colWidth * 2) + 10, statsY + 10, { width: colWidth - 20, align: 'center' });
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(`~${Math.ceil(summary.totalExams / 4)}`, margin + (colWidth * 2) + 10, statsY + 25, { width: colWidth - 20, align: 'center' });

    doc.y = statsY + statsBoxHeight + 10;
  }

  /**
   * Processar dados para resumo de ASO
   */
  processASOSummary(data) {
    if (!data || !data.byExamType) return { items: [], totalExams: 0, uniqueEmployees: 0 };

    const items = data.byExamType.map(typeGroup => ({
      type: typeGroup.type,
      description: this.getASOTypeDescription(typeGroup.type),
      quantity: typeGroup.count,
      employees: typeGroup.uniqueEmployees
    }));

    return {
      items,
      totalExams: data.summary.totalExams,
      uniqueEmployees: data.summary.uniqueEmployees
    };
  }

  /**
   * Processar lista de ASOs
   */
  processASOsList(data) {
    if (!data || !data.byDate) return [];
    return data.byDate;
  }

  /**
   * Desenhar tabela de resumo de ASO
   */
  drawASOSummaryTable(doc, items, startX, contentWidth) {
    const colWidths = {
      type: contentWidth * 0.3,
      description: contentWidth * 0.4,
      quantity: contentWidth * 0.15,
      employees: contentWidth * 0.15
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho
    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(startX, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#333333');

    doc.fillColor('#000000')
       .text('TIPO ASO', startX + 5, currentY + 6)
       .text('DESCRIÇÃO', startX + colWidths.type + 5, currentY + 6)
       .text('EXAMES', startX + colWidths.type + colWidths.description + 5, currentY + 6)
       .text('PESSOAS', startX + colWidths.type + colWidths.description + colWidths.quantity + 5, currentY + 6);

    currentY += rowHeight;

    // Dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#cccccc');

      doc.fillColor('#000000')
         .text(item.type, startX + 5, currentY + 6, { width: colWidths.type - 10 })
         .text(item.description, startX + colWidths.type + 5, currentY + 6, { width: colWidths.description - 10 })
         .text(item.quantity.toString(), startX + colWidths.type + colWidths.description + 5, currentY + 6, { width: colWidths.quantity - 10, align: 'center' })
         .text(item.employees.toString(), startX + colWidths.type + colWidths.description + colWidths.quantity + 5, currentY + 6, { width: colWidths.employees - 10, align: 'center' });

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Obter descrição do tipo de ASO
   */
  getASOTypeDescription(type) {
    const descriptions = {
      'admissional': 'Exame Admissional',
      'periodico': 'Exame Periódico',
      'demissional': 'Exame Demissional',
      'mudanca_funcao': 'Mudança de Função',
      'retorno_trabalho': 'Retorno ao Trabalho'
    };

    return descriptions[type] || type;
  }

  /**
   * Desenhar lista detalhada de ASOs
   */
  drawASOsList(doc, asosList, margin, contentWidth) {
    // Título da seção
    doc.fontSize(14)
       .font('Helvetica-Bold')
       .fillColor('#1D493C')
       .text('CRONOGRAMA DETALHADO POR DATA', margin, doc.y);

    doc.moveDown(1);

    asosList.forEach(dateGroup => {
      // Verificar se precisa de nova página
      if (doc.y > doc.page.height - 150) {
        doc.addPage();
      }

      // Data
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#1D493C')
         .text(`📅 ${new Date(dateGroup.date).toLocaleDateString('pt-BR')} (${dateGroup.count} exames - ${dateGroup.uniqueEmployees} colaboradores)`, margin, doc.y);

      doc.moveDown(0.5);

      // ASOs da data
      dateGroup.asos.forEach(aso => {
        const priorityIcon = this.getPriorityIcon(aso.priority);
        const examType = this.getASOTypeDescription(aso.tipoASO);

        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#333333')
           .text(`${priorityIcon} ${aso.employeeName} (${aso.employeeMatricula})`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        doc.fontSize(9)
           .fillColor('#666666')
           .text(`   ${examType} - ${aso.employeeSetor || 'Setor não informado'} - ${aso.employeeFuncao || 'Função não informada'}`, margin + 10, doc.y, {
             width: contentWidth - 20
           });

        if (aso.clinicaLocal) {
          doc.text(`   Clínica: ${aso.clinicaLocal}`, margin + 10, doc.y, {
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

module.exports = new ASOReportService();
