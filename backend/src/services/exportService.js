const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const analyticsService = require('./analyticsService');

class ExportService {
  constructor() {
    this.tempDir = path.join(__dirname, '../../temp');
    this.ensureTempDir();
  }

  /**
   * Garantir que o diretório temporário existe
   */
  ensureTempDir() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  /**
   * Exportar relatório em Excel
   */
  async exportToExcel(companyId, unitId = null, period = 30, options = {}) {
    try {
      console.log('📊 Gerando relatório Excel...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Carregar dados de analytics
      const analytics = await analyticsService.getDashboardAnalytics(companyId, unitId, period);
      console.log('📊 Dados de analytics carregados:', JSON.stringify(analytics, null, 2));

      if (!analytics || !analytics.metrics) {
        console.error('❌ Dados de analytics não encontrados ou inválidos');
        throw new Error('Dados de analytics não disponíveis');
      }

      // Criar workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'SSESMT - Sistema de Segurança do Trabalho';
      workbook.created = new Date();

      // Aba 1: Resumo Executivo
      console.log('📊 Criando aba: Resumo Executivo');
      const summarySheet = workbook.addWorksheet('Resumo Executivo');
      await this.createSummarySheet(summarySheet, analytics);

      // Aba 2: Métricas Detalhadas
      console.log('📊 Criando aba: Métricas');
      const metricsSheet = workbook.addWorksheet('Métricas');
      await this.createMetricsSheet(metricsSheet, analytics);

      // Aba 3: Tendências
      console.log('📊 Criando aba: Tendências');
      const trendsSheet = workbook.addWorksheet('Tendências');
      await this.createTrendsSheet(trendsSheet, analytics);

      // Aba 4: Top Funcionários
      console.log('📊 Criando aba: Top Funcionários');
      const employeesSheet = workbook.addWorksheet('Top Funcionários');
      await this.createEmployeesSheet(employeesSheet, analytics);

      // Aba 5: Performance do Sistema
      console.log('📊 Criando aba: Performance');
      const performanceSheet = workbook.addWorksheet('Performance');
      await this.createPerformanceSheet(performanceSheet, analytics);

      // Salvar arquivo
      const filename = `relatorio_analytics_${Date.now()}.xlsx`;
      const filepath = path.join(this.tempDir, filename);

      console.log('📊 Salvando arquivo Excel:', filepath);
      await workbook.xlsx.writeFile(filepath);

      console.log('✅ Relatório Excel gerado:', filename);
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório Excel:', error);
      throw error;
    }
  }

  /**
   * Criar aba de resumo executivo
   */
  async createSummarySheet(sheet, analytics) {
    console.log('📊 Criando aba de resumo executivo...');
    console.log('📊 Analytics recebidos:', JSON.stringify(analytics, null, 2));

    // Verificar se os dados existem
    if (!analytics || !analytics.metrics) {
      console.error('❌ Dados de analytics não encontrados para resumo executivo');
      // Adicionar dados de fallback
      analytics = {
        period: 30,
        generatedAt: new Date(),
        metrics: {
          total: 0,
          confirmationRate: 0,
          averageConfirmationTime: 0,
          pending: 0,
          expired: 0
        },
        performance: {
          emailDeliveryRate: 0,
          systemHealth: { score: 0, status: 'Sem dados' }
        }
      };
    }

    // Configurar colunas
    sheet.columns = [
      { header: 'Métrica', key: 'metric', width: 30 },
      { header: 'Valor', key: 'value', width: 20 },
      { header: 'Descrição', key: 'description', width: 50 }
    ];

    // Título (sem merge para melhor compatibilidade)
    sheet.getCell('A1').value = 'RELATÓRIO DE ANALYTICS - RESUMO EXECUTIVO';
    sheet.getCell('A1').font = { bold: true, size: 16 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    // Informações do relatório
    sheet.addRow([]);
    sheet.addRow(['Período:', `${analytics.period || 30} dias`, `Dados dos últimos ${analytics.period || 30} dias`]);
    sheet.addRow(['Gerado em:', (analytics.generatedAt || new Date()).toLocaleString('pt-BR'), 'Data e hora de geração']);
    sheet.addRow([]);

    // Métricas principais
    sheet.addRow(['MÉTRICAS PRINCIPAIS', '', '']);
    sheet.addRow(['Total de Confirmações', analytics.metrics.total || 0, 'Número total de confirmações registradas']);
    sheet.addRow(['Taxa de Confirmação', `${analytics.metrics.confirmationRate || 0}%`, 'Percentual de confirmações bem-sucedidas']);
    sheet.addRow(['Tempo Médio de Confirmação', `${analytics.metrics.averageConfirmationTime || 0}h`, 'Tempo médio para confirmar em horas']);
    sheet.addRow(['Confirmações Pendentes', analytics.metrics.pending || 0, 'Confirmações aguardando resposta']);
    sheet.addRow(['Confirmações Expiradas', analytics.metrics.expired || 0, 'Confirmações que expiraram']);

    // Performance do sistema
    sheet.addRow([]);
    sheet.addRow(['PERFORMANCE DO SISTEMA', '', '']);
    sheet.addRow(['Taxa de Entrega de Email', `${analytics.performance?.emailDeliveryRate || 0}%`, 'Percentual de emails entregues com sucesso']);
    sheet.addRow(['Saúde do Sistema', `${analytics.performance?.systemHealth?.score || 0}/100`, `Status: ${analytics.performance?.systemHealth?.status || 'Sem dados'}`]);

    // Estilizar cabeçalhos
    sheet.getRow(6).font = { bold: true };
    sheet.getRow(6).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    sheet.getRow(12).font = { bold: true };
    sheet.getRow(12).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    // Aplicar bordas
    const lastRow = sheet.lastRow.number;
    for (let i = 1; i <= lastRow; i++) {
      for (let j = 1; j <= 3; j++) {
        const cell = sheet.getCell(i, j);
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      }
    }

    console.log('✅ Aba de resumo executivo criada com sucesso');
  }

  /**
   * Criar aba de métricas detalhadas
   */
  async createMetricsSheet(sheet, analytics) {
    console.log('📊 Criando aba de métricas detalhadas...');

    // Configurar colunas
    sheet.columns = [
      { header: 'Tipo', key: 'type', width: 15 },
      { header: 'Total', key: 'total', width: 15 },
      { header: 'Confirmadas', key: 'confirmed', width: 15 },
      { header: 'Taxa de Confirmação', key: 'rate', width: 20 },
      { header: 'Tempo Médio (h)', key: 'avgTime', width: 20 }
    ];

    // Título
    sheet.mergeCells('A1:E1');
    sheet.getCell('A1').value = 'MÉTRICAS DETALHADAS POR TIPO';
    sheet.getCell('A1').font = { bold: true, size: 14 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.addRow([]);

    // Verificar se há dados de análise por tipo
    if (analytics.typeAnalysis && analytics.typeAnalysis.length > 0) {
      // Dados por tipo
      analytics.typeAnalysis.forEach(type => {
        sheet.addRow([
          type.type || 'N/A',
          type.total || 0,
          type.confirmed || 0,
          `${type.confirmationRate || 0}%`,
          `${type.averageTime || 0}h`
        ]);
      });
    } else {
      // Dados de fallback se não houver análise por tipo
      sheet.addRow(['EPI', 0, 0, '0%', '0h']);
      sheet.addRow(['Treinamento', 0, 0, '0%', '0h']);
      console.log('⚠️ Nenhum dado de análise por tipo encontrado, usando dados de fallback');
    }

    // Estilizar cabeçalho
    sheet.getRow(3).font = { bold: true };
    sheet.getRow(3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    console.log('✅ Aba de métricas detalhadas criada com sucesso');
  }

  /**
   * Criar aba de tendências
   */
  async createTrendsSheet(sheet, analytics) {
    console.log('📊 Criando aba de tendências...');

    // Configurar colunas
    sheet.columns = [
      { header: 'Data', key: 'date', width: 15 },
      { header: 'Total', key: 'total', width: 12 },
      { header: 'Confirmadas', key: 'confirmed', width: 15 },
      { header: 'Pendentes', key: 'pending', width: 15 },
      { header: 'Expiradas', key: 'expired', width: 15 },
      { header: 'Taxa (%)', key: 'rate', width: 15 }
    ];

    // Título
    sheet.mergeCells('A1:F1');
    sheet.getCell('A1').value = 'TENDÊNCIAS TEMPORAIS';
    sheet.getCell('A1').font = { bold: true, size: 14 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.addRow([]);

    // Verificar se há dados de tendências
    if (analytics.trends && analytics.trends.length > 0) {
      // Dados de tendências
      analytics.trends.forEach(trend => {
        sheet.addRow([
          new Date(trend.period).toLocaleDateString('pt-BR'),
          trend.total || 0,
          trend.confirmed || 0,
          trend.pending || 0,
          trend.expired || 0,
          `${trend.confirmationRate || 0}%`
        ]);
      });
    } else {
      // Dados de fallback se não houver tendências
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        sheet.addRow([
          date.toLocaleDateString('pt-BR'),
          0, 0, 0, 0, '0%'
        ]);
      }
      console.log('⚠️ Nenhum dado de tendências encontrado, usando dados de fallback');
    }

    // Estilizar cabeçalho
    sheet.getRow(3).font = { bold: true };
    sheet.getRow(3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    console.log('✅ Aba de tendências criada com sucesso');
  }

  /**
   * Criar aba de top funcionários
   */
  async createEmployeesSheet(sheet, analytics) {
    console.log('📊 Criando aba de top funcionários...');

    // Configurar colunas
    sheet.columns = [
      { header: 'Posição', key: 'position', width: 10 },
      { header: 'Nome', key: 'name', width: 30 },
      { header: 'Matrícula', key: 'matricula', width: 15 },
      { header: 'Unidade', key: 'unit', width: 20 },
      { header: 'Total', key: 'total', width: 12 },
      { header: 'Confirmadas', key: 'confirmed', width: 15 },
      { header: 'Taxa (%)', key: 'rate', width: 15 },
      { header: 'Tempo Médio (h)', key: 'avgTime', width: 20 }
    ];

    // Título
    sheet.mergeCells('A1:H1');
    sheet.getCell('A1').value = 'TOP FUNCIONÁRIOS POR CONFIRMAÇÕES';
    sheet.getCell('A1').font = { bold: true, size: 14 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.addRow([]);

    // Verificar se há dados de funcionários
    if (analytics.topEmployees && analytics.topEmployees.length > 0) {
      // Dados dos funcionários
      analytics.topEmployees.forEach((emp, index) => {
        sheet.addRow([
          index + 1,
          emp.employee?.name || 'N/A',
          emp.employee?.matricula || 'N/A',
          emp.employee?.unit || 'N/A',
          emp.totalConfirmations || 0,
          emp.confirmedCount || 0,
          `${emp.confirmationRate || 0}%`,
          `${emp.averageResponseTime || 0}h`
        ]);
      });
    } else {
      // Dados de fallback se não houver funcionários
      sheet.addRow([1, 'Nenhum funcionário encontrado', 'N/A', 'N/A', 0, 0, '0%', '0h']);
      console.log('⚠️ Nenhum dado de funcionários encontrado, usando dados de fallback');
    }

    // Estilizar cabeçalho
    sheet.getRow(3).font = { bold: true };
    sheet.getRow(3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    console.log('✅ Aba de top funcionários criada com sucesso');
  }

  /**
   * Criar aba de performance
   */
  async createPerformanceSheet(sheet, analytics) {
    console.log('📊 Criando aba de performance...');

    // Configurar colunas
    sheet.columns = [
      { header: 'Métrica', key: 'metric', width: 30 },
      { header: 'Valor', key: 'value', width: 20 },
      { header: 'Status', key: 'status', width: 20 }
    ];

    // Título
    sheet.mergeCells('A1:C1');
    sheet.getCell('A1').value = 'PERFORMANCE DO SISTEMA';
    sheet.getCell('A1').font = { bold: true, size: 14 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.addRow([]);

    // Verificar se há dados de performance
    const performance = analytics.performance || {};
    const emailDeliveryRate = performance.emailDeliveryRate || 0;
    const averageResponseTime = performance.averageResponseTime || 0;
    const systemHealth = performance.systemHealth || { score: 0, status: 'Sem dados' };

    // Métricas de performance
    sheet.addRow(['Taxa de Entrega de Email', `${emailDeliveryRate}%`,
      emailDeliveryRate >= 95 ? 'Excelente' :
      emailDeliveryRate >= 90 ? 'Bom' : 'Precisa Melhorar']);

    sheet.addRow(['Tempo Médio de Resposta', `${averageResponseTime}h`,
      averageResponseTime <= 24 ? 'Excelente' :
      averageResponseTime <= 48 ? 'Bom' : 'Precisa Melhorar']);

    sheet.addRow(['Score de Saúde do Sistema', `${systemHealth.score}/100`,
      systemHealth.status]);

    // Horários de pico
    sheet.addRow([]);
    sheet.addRow(['HORÁRIOS DE PICO', '', '']);
    if (performance.peakHours && performance.peakHours.length > 0) {
      performance.peakHours.forEach((peak, index) => {
        sheet.addRow([`${index + 1}º Horário de Pico`, `${peak.hour}:00`, `${peak.count} confirmações`]);
      });
    } else {
      sheet.addRow(['Nenhum horário de pico identificado', 'N/A', 'Dados insuficientes']);
    }

    // Análise de dispositivos
    sheet.addRow([]);
    sheet.addRow(['ANÁLISE DE DISPOSITIVOS', '', '']);
    if (performance.deviceAnalysis && performance.deviceAnalysis.length > 0) {
      performance.deviceAnalysis.forEach(device => {
        sheet.addRow([`Acesso via ${device.device}`, `${device.count} acessos`, `${device.percentage}%`]);
      });
    } else {
      sheet.addRow(['Nenhum dispositivo identificado', 'N/A', 'Dados insuficientes']);
    }

    // Estilizar cabeçalhos
    sheet.getRow(3).font = { bold: true };
    sheet.getRow(3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    const peakHeaderRow = sheet.lastRow.number - (performance.peakHours?.length || 1) - 1;
    sheet.getRow(peakHeaderRow).font = { bold: true };
    sheet.getRow(peakHeaderRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    const deviceHeaderRow = sheet.lastRow.number - (performance.deviceAnalysis?.length || 1);
    sheet.getRow(deviceHeaderRow).font = { bold: true };
    sheet.getRow(deviceHeaderRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6F3FF' }
    };

    console.log('✅ Aba de performance criada com sucesso');
  }

  /**
   * Exportar relatório em PDF
   */
  async exportToPDF(companyId, unitId = null, period = 30, options = {}) {
    try {
      console.log('📄 Gerando relatório PDF...');

      // Carregar dados de analytics
      const analytics = await analyticsService.getDashboardAnalytics(companyId, unitId, period);

      // Criar documento PDF
      const doc = new PDFDocument({ margin: 50 });
      const filename = `relatorio_analytics_${Date.now()}.pdf`;
      const filepath = path.join(this.tempDir, filename);

      // Stream para arquivo
      doc.pipe(fs.createWriteStream(filepath));

      // Cabeçalho
      doc.fontSize(20).text('RELATÓRIO DE ANALYTICS', { align: 'center' });
      doc.fontSize(14).text('Sistema de Confirmações Digitais', { align: 'center' });
      doc.moveDown();

      // Informações do relatório
      doc.fontSize(12);
      doc.text(`Período: ${analytics.period} dias`);
      doc.text(`Gerado em: ${analytics.generatedAt.toLocaleString('pt-BR')}`);
      doc.moveDown();

      // Métricas principais
      doc.fontSize(16).text('MÉTRICAS PRINCIPAIS', { underline: true });
      doc.fontSize(12);
      doc.text(`Total de Confirmações: ${analytics.metrics.total}`);
      doc.text(`Taxa de Confirmação: ${analytics.metrics.confirmationRate}%`);
      doc.text(`Tempo Médio de Confirmação: ${analytics.metrics.averageConfirmationTime}h`);
      doc.text(`Confirmações Pendentes: ${analytics.metrics.pending}`);
      doc.text(`Confirmações Expiradas: ${analytics.metrics.expired}`);
      doc.moveDown();

      // Performance do sistema
      doc.fontSize(16).text('PERFORMANCE DO SISTEMA', { underline: true });
      doc.fontSize(12);
      doc.text(`Taxa de Entrega de Email: ${analytics.performance.emailDeliveryRate}%`);
      doc.text(`Saúde do Sistema: ${analytics.performance.systemHealth.score}/100 (${analytics.performance.systemHealth.status})`);
      doc.text(`Tempo Médio de Resposta: ${analytics.performance.averageResponseTime}h`);
      doc.moveDown();

      // Análise por tipo
      doc.fontSize(16).text('ANÁLISE POR TIPO', { underline: true });
      doc.fontSize(12);
      analytics.typeAnalysis.forEach(type => {
        doc.text(`${type.type}: ${type.total} total, ${type.confirmed} confirmadas (${type.confirmationRate}%)`);
      });
      doc.moveDown();

      // Top funcionários
      doc.fontSize(16).text('TOP 5 FUNCIONÁRIOS', { underline: true });
      doc.fontSize(12);
      analytics.topEmployees.slice(0, 5).forEach((emp, index) => {
        doc.text(`${index + 1}. ${emp.employee.name} (${emp.employee.matricula}) - ${emp.totalConfirmations} confirmações (${emp.confirmationRate}%)`);
      });

      // Finalizar documento
      doc.end();

      console.log('✅ Relatório PDF gerado:', filename);
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório PDF:', error);
      throw error;
    }
  }

  /**
   * Exportar relatório em CSV (compatível com Google Sheets)
   */
  async exportToCSV(companyId, unitId = null, period = 30, options = {}) {
    try {
      console.log('📊 Gerando relatório CSV...');

      // Carregar dados de analytics
      const analytics = await analyticsService.getDashboardAnalytics(companyId, unitId, period);

      if (!analytics || !analytics.metrics) {
        throw new Error('Dados de analytics não disponíveis');
      }

      // Criar conteúdo CSV
      let csvContent = '';

      // Cabeçalho
      csvContent += 'RELATÓRIO DE ANALYTICS - RESUMO EXECUTIVO\n';
      csvContent += `Período,${analytics.period} dias\n`;
      csvContent += `Gerado em,${analytics.generatedAt.toLocaleString('pt-BR')}\n`;
      csvContent += '\n';

      // Métricas principais
      csvContent += 'MÉTRICAS PRINCIPAIS\n';
      csvContent += `Total de Confirmações,${analytics.metrics.total}\n`;
      csvContent += `Taxa de Confirmação,${analytics.metrics.confirmationRate}%\n`;
      csvContent += `Tempo Médio de Confirmação,${analytics.metrics.averageConfirmationTime}h\n`;
      csvContent += `Confirmações Pendentes,${analytics.metrics.pending}\n`;
      csvContent += `Confirmações Expiradas,${analytics.metrics.expired}\n`;
      csvContent += '\n';

      // Tendências
      csvContent += 'TENDÊNCIAS DIÁRIAS\n';
      csvContent += 'Data,Total,Confirmadas,Pendentes,Expiradas,Taxa (%)\n';

      if (analytics.trends && analytics.trends.length > 0) {
        analytics.trends.forEach(trend => {
          csvContent += `${new Date(trend.period).toLocaleDateString('pt-BR')},${trend.total},${trend.confirmed},${trend.pending},${trend.expired},${trend.confirmationRate}\n`;
        });
      }

      // Salvar arquivo
      const filename = `relatorio_analytics_${Date.now()}.csv`;
      const filepath = path.join(this.tempDir, filename);

      fs.writeFileSync(filepath, csvContent, 'utf8');

      console.log('✅ Relatório CSV gerado:', filename);
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório CSV:', error);
      throw error;
    }
  }

  /**
   * Limpar arquivos temporários antigos
   */
  async cleanupTempFiles(maxAgeHours = 24) {
    try {
      const files = fs.readdirSync(this.tempDir);
      const now = Date.now();
      const maxAge = maxAgeHours * 60 * 60 * 1000;

      for (const file of files) {
        const filepath = path.join(this.tempDir, file);
        const stats = fs.statSync(filepath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filepath);
          console.log(`🗑️ Arquivo temporário removido: ${file}`);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao limpar arquivos temporários:', error);
    }
  }
}

module.exports = new ExportService();
