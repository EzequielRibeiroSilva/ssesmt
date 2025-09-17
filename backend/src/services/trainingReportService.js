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
        },
        status: {
          [Op.in]: ['ativo', 'vencido']
        }
      };

      // Incluir filtro por unidade se especificado
      const includeEmployee = {
        model: Employee,
        as: 'employee',
        attributes: ['id', 'name', 'matricula', 'setor', 'funcao'],
        required: true,
        where: {
          companyId: companyId
        }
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
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false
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

      // Buscar informações da empresa
      const company = await Company.findByPk(companyId);
      if (!company) {
        throw new Error('Empresa não encontrada');
      }

      // Criar documento PDF
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        info: {
          Title: 'Cronograma de Treinamentos',
          Author: 'SSESMT',
          Subject: `Cronograma de Treinamentos - ${startDate} a ${endDate}`,
          Keywords: 'treinamentos, cronograma, ssesmt'
        }
      });

      // Configurar fonte padrão
      doc.font('Helvetica');

      // Cabeçalho
      this.drawHeader(doc, company, startDate, endDate);

      // Resumo geral
      this.drawTrainingSummary(doc, trainingDeliveries, startDate, endDate);

      // Lista detalhada
      this.drawTrainingDetailedList(doc, trainingDeliveries);

      // Finalizar documento
      doc.end();

      console.log('✅ [TRAINING REPORT] PDF gerado com sucesso');
      return doc;

    } catch (error) {
      console.error('❌ [TRAINING REPORT] Erro ao gerar PDF:', error);
      throw error;
    }
  }

  /**
   * Desenhar cabeçalho do PDF
   */
  drawHeader(doc, company, startDate, endDate) {
    const pageWidth = doc.page.width - 100;

    // Título principal
    doc.fontSize(16)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('CRONOGRAMA DE TREINAMENTOS', 50, 50, { align: 'center' });

    // Subtítulo
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#000000')
       .text('Lista de Treinamentos para Organização e Agendamento', 50, 75, { align: 'center' });

    // Data de geração
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR');
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#000000')
       .text(`Gerado em: ${dateStr} às ${timeStr}`, 50, 95, { align: 'center' });

    // Período de referência
    const startFormatted = new Date(startDate).toLocaleDateString('pt-BR');
    const endFormatted = new Date(endDate).toLocaleDateString('pt-BR');
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(`Período de referência: ${startFormatted} a ${endFormatted}`, 50, 115, { align: 'center' });

    return 140; // Retorna a posição Y para continuar
  }

  /**
   * Desenhar resumo geral
   */
  drawTrainingSummary(doc, trainingDeliveries, startDate, endDate) {
    let yPosition = 150;

    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('RESUMO GERAL', 50, yPosition);

    yPosition += 20;

    // Linha horizontal
    doc.moveTo(50, yPosition)
       .lineTo(550, yPosition)
       .strokeColor('#000000')
       .stroke();

    yPosition += 15;

    // Calcular estatísticas
    const totalTrainings = trainingDeliveries.length;
    const uniqueEmployees = new Set(trainingDeliveries.map(t => t.employee?.id)).size;
    const trainingTypes = new Set(trainingDeliveries.map(t => t.training?.name)).size;

    // Agrupar por categoria
    const byCategory = {};
    trainingDeliveries.forEach(training => {
      const category = training.training?.category || 'OUTROS';
      byCategory[category] = (byCategory[category] || 0) + 1;
    });

    // Desenhar estatísticas em colunas
    const colWidth = 150;

    // Cabeçalho das estatísticas
    doc.rect(50, yPosition, 450, 25)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('TOTAL DE TREINAMENTOS', 55, yPosition + 8, { width: colWidth - 10, align: 'center' })
       .text('TIPOS DIFERENTES', 55 + colWidth, yPosition + 8, { width: colWidth - 10, align: 'center' })
       .text('COLABORADORES', 55 + (colWidth * 2), yPosition + 8, { width: colWidth - 10, align: 'center' });

    yPosition += 25;

    // Dados das estatísticas
    doc.rect(50, yPosition, 450, 35)
       .fillAndStroke('#ffffff', '#000000');

    doc.fontSize(20)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text(totalTrainings.toString(), 55, yPosition + 10, { width: colWidth - 10, align: 'center' })
       .text(trainingTypes.toString(), 55 + colWidth, yPosition + 10, { width: colWidth - 10, align: 'center' })
       .text(uniqueEmployees.toString(), 55 + (colWidth * 2), yPosition + 10, { width: colWidth - 10, align: 'center' });

    yPosition += 50;

    // Resumo por categoria se houver dados
    if (Object.keys(byCategory).length > 0) {
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#000000')
         .text('RESUMO DE TREINAMENTOS NECESSÁRIOS', 50, yPosition);

      yPosition += 20;

      // Cabeçalho da tabela
      doc.fontSize(9)
         .font('Helvetica-Bold');

      doc.rect(50, yPosition, 450, 20)
         .fillAndStroke('#e0e0e0', '#000000');

      doc.fillColor('#000000')
         .text('DESCRIÇÃO DO TREINAMENTO', 55, yPosition + 6)
         .text('CATEGORIA', 350, yPosition + 6)
         .text('QTD', 450, yPosition + 6);

      yPosition += 20;

      // Dados da tabela
      doc.font('Helvetica');
      Object.entries(byCategory).forEach(([category, count], index) => {
        const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

        doc.rect(50, yPosition, 450, 20)
           .fillAndStroke(fillColor, '#000000');

        doc.fillColor('#000000')
           .fontSize(8)
           .text(category, 55, yPosition + 6, { width: 290 })
           .text(category.toUpperCase(), 350, yPosition + 6, { width: 95 })
           .text(count.toString(), 450, yPosition + 6, { width: 45 });

        yPosition += 20;
      });

      yPosition += 20;

      // Total destacado
      doc.rect(50, yPosition, 450, 25)
         .fillAndStroke('#f0f0f0', '#000000');

      doc.fillColor('#000000')
         .fontSize(12)
         .font('Helvetica-Bold')
         .text(`TOTAL GERAL: ${totalTrainings} treinamentos`, 50, yPosition + 8, {
           width: 450,
           align: 'center'
         });

      yPosition += 40;
    }

    return yPosition;
  }

  /**
   * Desenhar lista detalhada de colaboradores
   */
  drawTrainingDetailedList(doc, trainingDeliveries) {
    let yPosition = 300; // Posição inicial para a lista

    // Título da seção
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#000000')
       .text('LISTA DETALHADA DE COLABORADORES', 50, yPosition);

    yPosition += 20;

    if (trainingDeliveries.length === 0) {
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#000000')
         .text('Nenhum treinamento encontrado para o período selecionado.', 50, yPosition);
      return;
    }

    // Cabeçalho da tabela
    const headers = ['COLABORADOR', 'MAT.', 'SETOR', 'UNIDADE', 'TREINAMENTO', 'VENCIMENTO'];
    const colWidths = [120, 50, 80, 80, 140, 80];
    let xPosition = 50;

    doc.fontSize(9)
       .font('Helvetica-Bold');

    doc.rect(50, yPosition, 550, 20)
       .fillAndStroke('#e0e0e0', '#000000');

    doc.fillColor('#000000');
    headers.forEach((header, index) => {
      doc.text(header, xPosition + 5, yPosition + 6, { width: colWidths[index] - 10 });
      xPosition += colWidths[index];
    });

    yPosition += 20;

    // Dados da tabela
    doc.font('Helvetica');
    trainingDeliveries.forEach((training, index) => {
      // Verificar se precisa de nova página
      if (yPosition > 750) {
        doc.addPage();
        yPosition = 50;

        // Repetir cabeçalho na nova página
        xPosition = 50;
        doc.fontSize(9)
           .font('Helvetica-Bold');

        doc.rect(50, yPosition, 550, 20)
           .fillAndStroke('#e0e0e0', '#000000');

        doc.fillColor('#000000');
        headers.forEach((header, index) => {
          doc.text(header, xPosition + 5, yPosition + 6, { width: colWidths[index] - 10 });
          xPosition += colWidths[index];
        });

        yPosition += 20;
        doc.font('Helvetica');
      }

      // Linha da tabela
      xPosition = 50;
      const rowHeight = 20;
      const fillColor = index % 2 === 0 ? '#f9f9f9' : '#ffffff';

      doc.rect(50, yPosition, 550, rowHeight)
         .fillAndStroke(fillColor, '#000000');

      // Dados
      const employeeName = training.employee?.name || 'N/A';
      const matricula = training.employee?.matricula || 'N/A';
      const setor = training.employee?.setor || 'N/A';
      const unidade = training.employee?.Unit?.name || training.employee?.unidade || 'N/A';
      const trainingName = training.training?.name || 'N/A';
      const expirationDate = training.expirationDate
        ? new Date(training.expirationDate).toLocaleDateString('pt-BR')
        : 'N/A';

      const rowData = [employeeName, matricula, setor, unidade, trainingName, expirationDate];

      doc.fillColor('#000000')
         .fontSize(8);

      rowData.forEach((data, index) => {
        doc.text(data, xPosition + 5, yPosition + 6, {
          width: colWidths[index] - 10,
          ellipsis: true
        });
        xPosition += colWidths[index];
      });

      yPosition += rowHeight;
    });
  }
}

module.exports = new TrainingReportService();
