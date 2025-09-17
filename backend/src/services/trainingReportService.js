const { TrainingDelivery, Training, Employee, Unit, Company } = require('../models');
const PDFDocument = require('pdfkit');
const { Op } = require('sequelize');

class TrainingReportService {
  /**
   * Buscar cronograma de treinamentos por período
   */
  async getTrainingScheduleByPeriod({ companyId, startDate, endDate, unitId = null }) {
    try {
      console.log('📊 [TRAINING REPORT] Buscando cronograma de treinamentos por período:', {
        companyId,
        startDate,
        endDate,
        unitId
      });

      const whereClause = {
        expirationDate: {
          [Op.between]: [new Date(startDate), new Date(endDate)]
        }
        // Removido filtro de status - buscar TODOS os treinamentos que vencem no período
        // independente do status (ativo, vencido, renovado, etc.)
      };

      // Incluir filtro por unidade se especificado
      const includeEmployee = {
        model: Employee,
        as: 'employee',
        attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'UnitId'],
        required: true,
        where: {
          CompanyId: companyId // Corrigido: CompanyId com C maiúsculo
        },
        include: [
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
          }
        ]
      };

      if (unitId) {
        includeEmployee.where.UnitId = unitId;
      }

      const trainingDeliveries = await TrainingDelivery.findAll({
        where: whereClause,
        include: [
          includeEmployee,
          {
            model: Training,
            as: 'training',
            attributes: ['id', 'name', 'category', 'description']
          }
        ],
        order: [
          ['expirationDate', 'ASC'],
          ['nextTrainingDate', 'ASC']
        ]
      });

      console.log(`📊 [TRAINING REPORT] Encontrados ${trainingDeliveries.length} treinamentos no período`);

      return trainingDeliveries;

    } catch (error) {
      console.error('❌ [TRAINING REPORT] Erro ao buscar cronograma:', error);
      throw error;
    }
  }

  /**
   * Gerar PDF do cronograma de treinamentos
   */
  async generateTrainingSchedulePDF({ companyId, startDate, endDate, unitId = null }) {
    try {
      console.log('📄 [TRAINING REPORT] Gerando PDF do cronograma de treinamentos...');

      // Buscar dados
      const trainingDeliveries = await this.getTrainingScheduleByPeriod({
        companyId,
        startDate,
        endDate,
        unitId
      });

      // Processar dados para resumo
      const trainingSummary = this.processTrainingSummary(trainingDeliveries);
      const trainingsList = this.processTrainingsList(trainingDeliveries);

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
      this.drawTrainingHeader(doc, margin, contentWidth, { startDate, endDate, unitId });

      // RESUMO DE TREINAMENTOS
      this.drawTrainingSummary(doc, trainingSummary, margin, contentWidth);

      // LISTA DETALHADA DE COLABORADORES
      if (trainingsList.length > 0) {
        doc.moveDown(1);
        this.drawTrainingsList(doc, trainingsList, margin, contentWidth);
      }

      // RODAPÉ
      this.drawFooter(doc, margin, contentWidth);

      doc.end();

      return new Promise((resolve, reject) => {
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(chunks);
          console.log('✅ [TRAINING REPORT] PDF gerado com sucesso');
          resolve(pdfBuffer);
        });
        doc.on('error', reject);
      });

    } catch (error) {
      console.error('❌ [TRAINING REPORT] Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Processar dados para resumo de treinamentos
   */
  processTrainingSummary(trainingDeliveries) {
    const totalTrainings = trainingDeliveries.length;
    const uniqueEmployees = new Set(trainingDeliveries.map(t => t.employee?.id)).size;
    const trainingTypes = new Set(trainingDeliveries.map(t => t.training?.name)).size;

    // Agrupar por categoria
    const byCategory = {};
    trainingDeliveries.forEach(training => {
      const category = training.training?.category || 'SEGURANÇA';
      byCategory[category] = (byCategory[category] || 0) + 1;
    });

    const items = Object.entries(byCategory).map(([category, count]) => ({
      description: category,
      type: category.toUpperCase(),
      quantity: count
    }));

    return {
      totalTrainings,
      uniqueEmployees,
      trainingTypes,
      items
    };
  }

  /**
   * Processar dados para lista de treinamentos
   */
  processTrainingsList(trainingDeliveries) {
    return trainingDeliveries.map(training => ({
      employeeName: training.employee?.name || 'N/A',
      employeeMatricula: training.employee?.matricula || 'N/A',
      sector: training.employee?.setor || 'N/A',
      unitName: training.employee?.unit?.name || 'N/A',
      trainingName: training.training?.name || 'N/A',
      trainingCategory: training.training?.category || 'SEGURANÇA',
      expirationDate: training.expirationDate,
      status: training.status || 'ativo'
    }));
  }

  /**
   * Desenhar cabeçalho do PDF de treinamentos
   */
  drawTrainingHeader(doc, margin, contentWidth, filters) {
    // Título principal
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('CRONOGRAMA DE TREINAMENTOS', margin, margin, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Subtítulo
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#000000')
       .text('Lista de Treinamentos para Organização e Agendamento', margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Data de geração
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR');
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#000000')
       .text(`Gerado em: ${dateStr} às ${timeStr}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(0.5);

    // Período de referência
    const startFormatted = new Date(filters.startDate).toLocaleDateString('pt-BR');
    const endFormatted = new Date(filters.endDate).toLocaleDateString('pt-BR');
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(`Período de referência: ${startFormatted} a ${endFormatted}`, margin, doc.y, {
         width: contentWidth,
         align: 'center'
       });

    doc.moveDown(1);
  }

  /**
   * Desenhar resumo de treinamentos
   */
  drawTrainingSummary(doc, summary, margin, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('RESUMO GERAL', margin, doc.y);

    doc.moveDown(0.5);

    // Estatísticas gerais
    this.drawTrainingStats(doc, summary, margin, contentWidth);

    // Tabela de resumo por categoria
    if (summary.items && summary.items.length > 0) {
      doc.moveDown(1);
      this.drawTrainingSummaryTable(doc, summary.items, margin, contentWidth);
    } else {
      doc.moveDown(0.5);
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#000000')
         .text('Nenhum treinamento encontrado para o período selecionado.', margin, doc.y, {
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
       .text(`TOTAL GERAL: ${summary.totalTrainings} treinamentos`, margin, totalBoxY + 8, {
         width: contentWidth,
         align: 'center'
       });

    doc.y = totalBoxY + totalBoxHeight + 10;
  }

  /**
   * Desenhar estatísticas gerais de treinamentos
   */
  drawTrainingStats(doc, summary, margin, contentWidth) {
    const colWidth = contentWidth / 3;
    const rowHeight = 50;
    const startY = doc.y;

    // Cabeçalho das estatísticas
    doc.rect(margin, startY, contentWidth, 25)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('TOTAL DE TREINAMENTOS', margin + 5, startY + 8, { width: colWidth - 10, align: 'center' })
       .text('TIPOS DIFERENTES', margin + colWidth + 5, startY + 8, { width: colWidth - 10, align: 'center' })
       .text('COLABORADORES', margin + (colWidth * 2) + 5, startY + 8, { width: colWidth - 10, align: 'center' });

    // Dados das estatísticas
    doc.rect(margin, startY + 25, contentWidth, 35)
       .fillAndStroke('#ffffff', '#000000');

    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(summary.totalTrainings.toString(), margin + 5, startY + 35, { width: colWidth - 10, align: 'center' })
       .text(summary.trainingTypes.toString(), margin + colWidth + 5, startY + 35, { width: colWidth - 10, align: 'center' })
       .text(summary.uniqueEmployees.toString(), margin + (colWidth * 2) + 5, startY + 35, { width: colWidth - 10, align: 'center' });

    doc.y = startY + 70;
  }

  /**
   * Desenhar tabela de resumo por categoria
   */
  drawTrainingSummaryTable(doc, items, margin, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('RESUMO DE TREINAMENTOS NECESSÁRIOS', margin, doc.y);

    doc.moveDown(0.5);

    const colWidths = {
      description: contentWidth * 0.6,
      category: contentWidth * 0.2,
      quantity: contentWidth * 0.2
    };

    let currentY = doc.y;
    const rowHeight = 20;

    // Cabeçalho
    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(margin, currentY, contentWidth, rowHeight)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fillColor('#000000')
       .text('DESCRIÇÃO DO TREINAMENTO', margin + 5, currentY + 6)
       .text('CATEGORIA', margin + colWidths.description + 5, currentY + 6)
       .text('QTD', margin + colWidths.description + colWidths.category + 5, currentY + 6);

    currentY += rowHeight;

    // Dados
    doc.font('Helvetica');
    items.forEach((item, index) => {
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(margin, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#000000');

      doc.fillColor('#000000')
         .text(item.description, margin + 5, currentY + 6, { width: colWidths.description - 10 })
         .text(item.type.toUpperCase(), margin + colWidths.description + 5, currentY + 6, { width: colWidths.category - 10 })
         .text(item.quantity.toString(), margin + colWidths.description + colWidths.category + 5, currentY + 6, { width: colWidths.quantity - 10 });

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Desenhar lista detalhada de colaboradores
   */
  drawTrainingsList(doc, trainingsList, margin, contentWidth) {
    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('LISTA DETALHADA DE COLABORADORES', margin, doc.y);

    doc.moveDown(0.5);

    // Definir larguras das colunas (ajustadas para caber na página)
    const colWidths = {
      colaborador: contentWidth * 0.18,
      matricula: contentWidth * 0.08,
      setor: contentWidth * 0.12,
      unidade: contentWidth * 0.12,
      treinamento: contentWidth * 0.25,
      categoria: contentWidth * 0.12,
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
       .text('TREINAMENTO', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + 5, currentY + 6)
       .text('CATEGORIA', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.treinamento + 5, currentY + 6)
       .text('VENCIMENTO', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.treinamento + colWidths.categoria + 5, currentY + 6);

    currentY += rowHeight;

    // Dados dos colaboradores
    doc.font('Helvetica');
    trainingsList.forEach((training, index) => {
      // Verificar se precisa de nova página
      if (currentY > doc.page.height - 100) {
        doc.addPage();
        currentY = margin + 50;
      }

      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(margin, currentY, contentWidth, rowHeight)
         .fillAndStroke(fillColor, '#000000');

      const vencimento = training.expirationDate ? new Date(training.expirationDate).toLocaleDateString('pt-BR') : 'N/A';

      doc.fillColor('#000000')
         .fontSize(8)
         .text(training.employeeName || 'N/A', margin + 5, currentY + 6, { width: colWidths.colaborador - 10 })
         .text(training.employeeMatricula || 'N/A', margin + colWidths.colaborador + 5, currentY + 6, { width: colWidths.matricula - 10 })
         .text(training.sector || 'N/A', margin + colWidths.colaborador + colWidths.matricula + 5, currentY + 6, { width: colWidths.setor - 10 })
         .text(training.unitName || 'N/A', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + 5, currentY + 6, { width: colWidths.unidade - 10 })
         .text(training.trainingName || 'N/A', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + 5, currentY + 6, { width: colWidths.treinamento - 10 })
         .text(training.trainingCategory || 'SEGURANÇA', margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.treinamento + 5, currentY + 6, { width: colWidths.categoria - 10 })
         .text(vencimento, margin + colWidths.colaborador + colWidths.matricula + colWidths.setor + colWidths.unidade + colWidths.treinamento + colWidths.categoria + 5, currentY + 6, { width: colWidths.vencimento - 10 });

      currentY += rowHeight;
    });

    doc.y = currentY;
  }

  /**
   * Desenhar rodapé do PDF
   */
  drawFooter(doc, margin, contentWidth) {
    const footerY = doc.page.height - 50;

    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#666666')
       .text(
         `Documento gerado automaticamente pelo Sistema SSESMT em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`,
         margin,
         footerY,
         {
           width: contentWidth,
           align: 'center'
         }
       );
  }
}

module.exports = new TrainingReportService();
