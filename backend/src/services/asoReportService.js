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
      // Usar dataVencimento que já vem processado do ASOAlertService
      const dueDate = aso.dataVencimento || aso.vencimento;
      if (!dueDate) {
        console.warn('⚠️ [ASO REPORT] ASO sem data de vencimento:', aso.asoId || aso.id);
        return; // Pular este ASO
      }

      const dateKey = new Date(dueDate).toISOString().split('T')[0];

      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          date: dateKey,
          exams: [], // Mudança: usar 'exams' em vez de 'asos' para compatibilidade com frontend
          count: 0,
          employees: new Set()
        };
      }

      // Estruturar dados no formato esperado pelo frontend
      const examData = {
        employeeId: aso.employeeId,
        employeeName: aso.employee_name || 'Nome não informado',
        employeeMatricula: aso.employee_matricula || 'N/A',
        sector: aso.employee_setor || 'Setor não informado',
        unitName: aso.employee_unidade || aso.unitName || 'Unidade não informada',
        examType: aso.exam_type || aso.tipoExame || 'Não especificado',
        examesMedicos: aso.exames_medicos || 'Clínico Ocupacional', // Nova coluna
        dataVencimento: dueDate,
        asoId: aso.asoId,
        tipoASO: aso.tipoASO
      };

      grouped[dateKey].exams.push(examData);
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
      const examType = aso.tipoExame || aso.tipoASO || 'Não especificado';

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

      // LISTA DETALHADA DE COLABORADORES
      if (asosList.length > 0) {
        doc.moveDown(1);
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
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('CRONOGRAMA DE EXAMES ASO', margin, margin, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Subtítulo
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#000000')
       .text('Lista de Exames Médicos Ocupacionais para Organização e Agendamento', margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Data de geração
    const now = new Date();
    const generatedAt = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#000000')
       .text(`Gerado em: ${generatedAt}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.3);

    // Período de referência
    const startDate = filters.startDate ? new Date(filters.startDate).toLocaleDateString('pt-BR') : 'N/A';
    const endDate = filters.endDate ? new Date(filters.endDate).toLocaleDateString('pt-BR') : 'N/A';

    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(`Período de referência: ${startDate} a ${endDate}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(1);
  }

  /**
   * Desenhar resumo de exames ASO
   */
  drawASOSummary(doc, summary, margin, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('RESUMO GERAL', margin, doc.y);

    doc.moveDown(0.5);

    // Linha horizontal
    doc.moveTo(margin, doc.y)
       .lineTo(margin + contentWidth, doc.y)
       .strokeColor('#000000')
       .stroke();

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
         .fillColor('#000000')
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
       .fillAndStroke('#f0f0f0', '#000000');

    doc.fillColor('#000000')
       .fontSize(12)
       .font('Helvetica-Bold')
       .text(`TOTAL GERAL: ${summary.totalExams} exames`,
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
    const colWidth = contentWidth / 3;
    const statsY = doc.y;

    // Cabeçalho das estatísticas
    doc.rect(margin, statsY, contentWidth, 25)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('TOTAL DE EXAMES', margin + 5, statsY + 8, { width: colWidth - 10, align: 'center' })
       .text('TIPOS DIFERENTES', margin + colWidth + 5, statsY + 8, { width: colWidth - 10, align: 'center' })
       .text('COLABORADORES', margin + (colWidth * 2) + 5, statsY + 8, { width: colWidth - 10, align: 'center' });

    // Dados das estatísticas
    doc.rect(margin, statsY + 25, contentWidth, 35)
       .fillAndStroke('#ffffff', '#000000');

    const examTypes = summary.items ? summary.items.length : 0;

    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.totalExams.toString(), margin + 5, statsY + 35, { width: colWidth - 10, align: 'center' })
       .text(examTypes.toString(), margin + colWidth + 5, statsY + 35, { width: colWidth - 10, align: 'center' })
       .text(summary.uniqueEmployees.toString(), margin + (colWidth * 2) + 5, statsY + 35, { width: colWidth - 10, align: 'center' });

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

    const allExams = [];

    data.byDate.forEach(dateGroup => {
      if (dateGroup.exams && Array.isArray(dateGroup.exams)) {
        dateGroup.exams.forEach(exam => {
          allExams.push({
            ...exam,
            date: dateGroup.date
          });
        });
      }
    });

    return allExams.sort((a, b) => new Date(a.dataVencimento) - new Date(b.dataVencimento));
  }

  /**
   * Desenhar tabela de resumo de ASO
   */
  drawASOSummaryTable(doc, items, startX, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('RESUMO DE EXAMES NECESSÁRIOS', startX, doc.y);

    doc.moveDown(0.5);

    const colWidths = {
      description: contentWidth * 0.6,
      ca: contentWidth * 0.2,
      quantity: contentWidth * 0.2
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho
    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(startX, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fillColor('#000000')
       .text('DESCRIÇÃO DO EXAME', startX + 5, currentY + 6)
       .text('TIPO', startX + colWidths.description + 5, currentY + 6)
       .text('QTD', startX + colWidths.description + colWidths.ca + 5, currentY + 6);

    currentY += rowHeight;

    // Dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(startX, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#000000');

      doc.fillColor('#000000')
         .text(item.description, startX + 5, currentY + 6, { width: colWidths.description - 10 })
         .text(item.type.toUpperCase(), startX + colWidths.description + 5, currentY + 6, { width: colWidths.ca - 10 })
         .text(item.quantity.toString(), startX + colWidths.description + colWidths.ca + 5, currentY + 6, { width: colWidths.quantity - 10 });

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
   * Desenhar lista detalhada de colaboradores
   */
  drawASOsList(doc, asosList, margin, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('LISTA DETALHADA DE COLABORADORES', margin, doc.y);

    doc.moveDown(0.5);

    // Definir larguras das colunas (ajustadas para incluir nova coluna)
    const colWidths = {
      colaborador: contentWidth * 0.18,
      matricula: contentWidth * 0.08,
      setor: contentWidth * 0.12,
      unidade: contentWidth * 0.12,
      exameMedico: contentWidth * 0.22,
      tipoASO: contentWidth * 0.15,
      vencimento: contentWidth * 0.13
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho da tabela
    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(margin, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fillColor('#000000')
       .text('COLABORADOR', margin + 5, currentY + 6)
       .text('MAT.', margin + colWidths.colaborador + 5, currentY + 6)
       .text('SETOR', margin + colWidths.colaborador + colWidths.matricula + 5, currentY + 6)
       .text('UNIDADE', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + 5, currentY + 6)
       .text('EXAME MÉDICO', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + 5, currentY + 6)
       .text('TIPO ASO', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.exameMedico + 5, currentY + 6)
       .text('VENCIMENTO', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.exameMedico + colWidths.tipoASO + 5, currentY + 6);

    currentY += rowHeight;

    // Dados dos colaboradores
    doc.font('Helvetica');
    asosList.forEach((aso, index) => {
      // Verificar se precisa de nova página
      if (currentY > doc.page.height - 100) {
        doc.addPage();
        currentY = margin + 50;
      }

      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(margin, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#000000');

      const vencimento = aso.dataVencimento ? new Date(aso.dataVencimento).toLocaleDateString('pt-BR') : 'N/A';
      const examType = this.getASOTypeDescription(aso.examType || aso.exam_type || aso.tipoExame || aso.tipoASO);
      const examesMedicos = aso.examesMedicos || aso.exames_medicos || 'Clínico Ocupacional';

      doc.fillColor('#000000')
         .fontSize(8)
         .text(aso.employeeName || aso.employee_name || 'N/A', margin + 5, currentY + 6, { width: colWidths.colaborador - 10 })
         .text(aso.employeeMatricula || aso.employee_matricula || 'N/A', margin + colWidths.colaborador + 5, currentY + 6, { width: colWidths.matricula - 10 })
         .text(aso.sector || aso.employee_setor || aso.employeeSetor || 'N/A', margin + colWidths.colaborador + colWidths.matricula + 5, currentY + 6, { width: colWidths.setor - 10 })
         .text(aso.unitName || aso.employee_unidade || aso.employeeUnidade || 'N/A', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + 5, currentY + 6, { width: colWidths.unidade - 10 })
         .text(examesMedicos, margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + 5, currentY + 6, { width: colWidths.exameMedico - 10 })
         .text(examType, margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.exameMedico + 5, currentY + 6, { width: colWidths.tipoASO - 10 })
         .text(vencimento, margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.exameMedico + colWidths.tipoASO + 5, currentY + 6, { width: colWidths.vencimento - 10 });

      currentY += rowHeight;
    });

    doc.y = currentY;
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
