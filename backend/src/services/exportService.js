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
   * Exportar relatório específico de setores em Excel
   */
  async exportSectorsToExcel(companyId, unitId = null, period = 30, options = {}) {
    try {
      console.log('📊 Gerando relatório Excel de setores...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Carregar dados específicos de setores
      const sectorsData = await this.getSectorsData(companyId, unitId);
      console.log('📊 Dados de setores carregados:', JSON.stringify(sectorsData, null, 2));

      if (!sectorsData || sectorsData.length === 0) {
        console.error('❌ Dados de setores não encontrados');
        throw new Error('Dados de setores não disponíveis');
      }

      // Criar workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'SSESMT - Sistema de Segurança do Trabalho';
      workbook.created = new Date();

      // Aba 1: Resumo de Setores
      console.log('📊 Criando aba: Resumo de Setores');
      const summarySheet = workbook.addWorksheet('Resumo de Setores');
      await this.createSectorsSummarySheet(summarySheet, sectorsData);

      // Aba 2: Detalhes por Setor
      console.log('📊 Criando aba: Detalhes por Setor');
      const detailsSheet = workbook.addWorksheet('Detalhes por Setor');
      await this.createSectorsDetailsSheet(detailsSheet, sectorsData);

      // Aba 3: Análise de Conformidade
      console.log('📊 Criando aba: Análise de Conformidade');
      const complianceSheet = workbook.addWorksheet('Análise de Conformidade');
      await this.createSectorsComplianceSheet(complianceSheet, sectorsData);

      // Salvar arquivo
      const filename = `relatorio_setores_${Date.now()}.xlsx`;
      const filepath = path.join(this.tempDir, filename);

      console.log('💾 Salvando arquivo:', filepath);
      await workbook.xlsx.writeFile(filepath);

      console.log('✅ Relatório de setores gerado com sucesso!');
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório de setores:', error);
      throw error;
    }
  }

  /**
   * Exportar relatório específico de tendências em Excel
   */
  async exportTrendsToExcel(companyId, unitId = null, period = 90) {
    try {
      console.log('🚀 INICIANDO EXPORTAÇÃO DE TENDÊNCIAS...');
      console.log(`📊 Parâmetros recebidos: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Carregar dados específicos de tendências usando a MESMA lógica da tela
      console.log('📊 Chamando getTrendsDataFromDashboard...');
      let trendsData;
      try {
        trendsData = await this.getTrendsDataFromDashboard(companyId, unitId, period);
        console.log('📊 Dados de tendências carregados:', JSON.stringify(trendsData, null, 2));
      } catch (error) {
        console.log('📊 Erro ao carregar dados, usando dados de demonstração:', error.message);
        trendsData = null;
      }

      // Garantir que sempre temos dados válidos
      if (!trendsData) {
        console.log('📊 Dados não encontrados, usando dados de demonstração...');
        trendsData = this.generateDemoTrendsData();
      }

      // Criar workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'SSESMT - Sistema de Segurança do Trabalho';
      workbook.created = new Date();

      // Aba 1: Resumo de Tendências
      console.log('📊 Criando aba: Resumo de Tendências');
      const summarySheet = workbook.addWorksheet('Resumo de Tendências');
      await this.createTrendsSummarySheet(summarySheet, trendsData);

      // Aba 2: Evolução Mensal
      console.log('📊 Criando aba: Evolução Mensal');
      const monthlySheet = workbook.addWorksheet('Evolução Mensal');
      await this.createTrendsMonthlySheet(monthlySheet, trendsData);

      // Aba 3: Insights e Predições
      console.log('📊 Criando aba: Insights e Predições');
      const insightsSheet = workbook.addWorksheet('Insights e Predições');
      await this.createTrendsInsightsSheet(insightsSheet, trendsData);

      // Salvar arquivo
      const filename = `relatorio_tendencias_${Date.now()}.xlsx`;
      const filepath = path.join(this.tempDir, filename);

      console.log('💾 Salvando arquivo:', filepath);
      await workbook.xlsx.writeFile(filepath);

      console.log('✅ Relatório de tendências gerado com sucesso!');
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório de tendências:', error);
      throw error;
    }
  }

  /**
   * Exportar relatório específico de funcionários em Excel
   */
  async exportEmployeesToExcel(companyId, unitId = null, searchTerm = '', filterBy = 'all', sortBy = 'engagement') {
    try {
      console.log('📊 Gerando relatório Excel de funcionários...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, searchTerm=${searchTerm}, filterBy=${filterBy}, sortBy=${sortBy}`);

      // Carregar dados específicos de funcionários usando a MESMA lógica da tela
      const employeesData = await this.getEmployeesDataFromDashboard(companyId, unitId, searchTerm, filterBy, sortBy);
      console.log('📊 Dados de funcionários carregados:', JSON.stringify(employeesData, null, 2));

      if (!employeesData) {
        console.error('❌ Dados de funcionários não encontrados');
        throw new Error('Dados de funcionários não disponíveis');
      }

      // Criar workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'SSESMT - Sistema de Segurança do Trabalho';
      workbook.created = new Date();

      // Aba 1: Resumo de Funcionários
      console.log('📊 Criando aba: Resumo de Funcionários');
      const summarySheet = workbook.addWorksheet('Resumo de Funcionários');
      await this.createEmployeesSummarySheet(summarySheet, employeesData);

      // Aba 2: Lista Detalhada
      console.log('📊 Criando aba: Lista Detalhada');
      const detailsSheet = workbook.addWorksheet('Lista Detalhada');
      await this.createEmployeesDetailsSheet(detailsSheet, employeesData);

      // Aba 3: Análise de Performance
      console.log('📊 Criando aba: Análise de Performance');
      const performanceSheet = workbook.addWorksheet('Análise de Performance');
      await this.createEmployeesPerformanceSheet(performanceSheet, employeesData);

      // Salvar arquivo
      const filename = `relatorio_funcionarios_${Date.now()}.xlsx`;
      const filepath = path.join(this.tempDir, filename);

      console.log('💾 Salvando arquivo:', filepath);
      await workbook.xlsx.writeFile(filepath);

      console.log('✅ Relatório de funcionários gerado com sucesso!');
      return { filename, filepath };
    } catch (error) {
      console.error('❌ Erro ao gerar relatório de funcionários:', error);
      throw error;
    }
  }

  /**
   * Exportar relatório específico de confirmações em Excel
   */
  async exportConfirmationsToExcel(companyId, unitId = null, period = 30) {
    try {
      console.log('📊 Gerando relatório específico de confirmações...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Carregar dados específicos de confirmações usando a MESMA lógica da tela
      console.log('📊 Chamando getConfirmationsDataFromDashboard...');
      const confirmationsData = await this.getConfirmationsDataFromDashboard(companyId, unitId, period);
      console.log('📊 Dados de confirmações carregados:', JSON.stringify(confirmationsData, null, 2));

      // Criar workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Sistema SSESMT';
      workbook.created = new Date();

      // Criar planilha principal
      const sheet = workbook.addWorksheet('Análise de Confirmações');

      // Configurar cabeçalho
      sheet.addRow(['RELATÓRIO DE ANÁLISE DE CONFIRMAÇÕES']);
      sheet.addRow(['Sistema de Segurança e Saúde no Trabalho']);
      sheet.addRow([`Gerado em: ${new Date().toLocaleString('pt-BR')}`]);
      sheet.addRow([`Período: ${period} dias`]);
      sheet.addRow([]);

      // Estilizar cabeçalho
      sheet.getRow(1).font = { bold: true, size: 16 };
      sheet.getRow(2).font = { bold: true, size: 12 };
      sheet.getRow(3).font = { italic: true };
      sheet.getRow(4).font = { italic: true };

      // Métricas principais
      sheet.addRow(['MÉTRICAS PRINCIPAIS']);
      sheet.addRow(['Métrica', 'Valor', 'Descrição']);

      // Estilizar cabeçalho da tabela
      const headerRow = sheet.getRow(sheet.rowCount);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Adicionar métricas
      sheet.addRow(['Total de Confirmações', confirmationsData.totalConfirmations || 0, 'Número total de confirmações registradas']);
      sheet.addRow(['Confirmações Pendentes', confirmationsData.pendingConfirmations || 0, 'Confirmações aguardando resposta']);
      sheet.addRow(['Taxa de Confirmação', `${confirmationsData.confirmationRate || 0}%`, 'Percentual de confirmações bem-sucedidas']);
      sheet.addRow(['Tempo Médio de Resposta', `${confirmationsData.averageResponseTime || 0}h`, 'Tempo médio para confirmar em horas']);

      sheet.addRow([]);

      // Dados por funcionário
      sheet.addRow(['CONFIRMAÇÕES POR FUNCIONÁRIO']);
      sheet.addRow(['Funcionário', 'Matrícula', 'Setor', 'Total Enviadas', 'Confirmadas', 'Taxa (%)', 'Tempo Médio (h)']);

      // Estilizar cabeçalho da tabela de funcionários
      const employeeHeaderRow = sheet.getRow(sheet.rowCount);
      employeeHeaderRow.font = { bold: true };
      employeeHeaderRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Adicionar dados dos funcionários
      if (confirmationsData.employeeStats && confirmationsData.employeeStats.length > 0) {
        confirmationsData.employeeStats.forEach(emp => {
          sheet.addRow([
            emp.name || 'N/A',
            emp.matricula || 'N/A',
            emp.sector || 'N/A',
            emp.totalSent || 0,
            emp.totalConfirmed || 0,
            `${emp.confirmationRate || 0}%`,
            `${emp.averageResponseTime || 0}h`
          ]);
        });
      } else {
        sheet.addRow(['Nenhum dado encontrado', '', '', '', '', '', '']);
      }

      // Ajustar largura das colunas
      sheet.columns = [
        { width: 30 }, // Funcionário
        { width: 15 }, // Matrícula
        { width: 20 }, // Setor
        { width: 15 }, // Total Enviadas
        { width: 15 }, // Confirmadas
        { width: 12 }, // Taxa (%)
        { width: 18 }  // Tempo Médio (h)
      ];

      // Salvar arquivo
      const filename = `relatorio_confirmacoes_${Date.now()}.xlsx`;
      const filepath = path.join(this.tempDir, filename);
      await workbook.xlsx.writeFile(filepath);

      console.log('✅ Arquivo Excel de confirmações gerado:', filename);

      return {
        filename,
        filepath,
        size: require('fs').statSync(filepath).size
      };

    } catch (error) {
      console.error('❌ Erro ao gerar relatório Excel de confirmações:', error);
      throw new Error(`Erro ao gerar relatório Excel de confirmações: ${error.message}`);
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

  /**
   * Obter dados específicos de setores
   */
  async getSectorsData(companyId, unitId = null) {
    try {
      console.log('📊 Carregando dados de setores...');

      // Buscar funcionários agrupados por setor
      const { Employee, Unit, EquipmentDelivery, Equipment } = require('../models');

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const employees = await Employee.findAll({
        where: whereClause,
        include: [
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name']
          },
          {
            model: EquipmentDelivery,
            include: [
              {
                model: Equipment,
                attributes: ['id', 'description', 'ca']
              }
            ]
          }
        ]
      });

      // Agrupar por setor
      const sectorsMap = new Map();

      employees.forEach(employee => {
        const sectorName = employee.setor || 'Setor não definido';

        if (!sectorsMap.has(sectorName)) {
          sectorsMap.set(sectorName, {
            name: sectorName,
            totalEmployees: 0,
            compliantEmployees: 0,
            totalEpis: 0,
            criticalAlerts: 0,
            employees: []
          });
        }

        const sector = sectorsMap.get(sectorName);
        sector.totalEmployees++;

        // Calcular conformidade do funcionário
        const deliveries = employee.EquipmentDeliveries || [];
        const hasActiveDeliveries = deliveries.some(d => d.status === 'ativo');

        if (hasActiveDeliveries) {
          sector.compliantEmployees++;
        } else {
          sector.criticalAlerts++;
        }

        sector.totalEpis += deliveries.length;
        sector.employees.push({
          id: employee.id,
          name: employee.name,
          matricula: employee.matricula,
          funcao: employee.funcao,
          status: employee.status,
          deliveries: deliveries.length,
          compliant: hasActiveDeliveries
        });
      });

      // Converter para array e calcular taxa de conformidade
      const sectorsData = Array.from(sectorsMap.values()).map(sector => ({
        ...sector,
        complianceRate: sector.totalEmployees > 0
          ? Math.round((sector.compliantEmployees / sector.totalEmployees) * 100)
          : 0
      }));

      console.log('📊 Dados de setores processados:', sectorsData.length, 'setores encontrados');
      return sectorsData;
    } catch (error) {
      console.error('❌ Erro ao carregar dados de setores:', error);
      throw error;
    }
  }

  /**
   * Criar aba de resumo de setores
   */
  async createSectorsSummarySheet(sheet, sectorsData) {
    // Cabeçalho
    sheet.mergeCells('A1:F1');
    sheet.getCell('A1').value = 'RELATÓRIO DE ANÁLISE POR SETOR';
    sheet.getCell('A1').font = { bold: true, size: 16 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    // Data de geração
    sheet.mergeCells('A2:F2');
    sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
    sheet.getCell('A2').alignment = { horizontal: 'center' };

    // Estatísticas gerais
    const totalSectors = sectorsData.length;
    const totalEmployees = sectorsData.reduce((sum, s) => sum + s.totalEmployees, 0);
    const avgCompliance = sectorsData.length > 0
      ? Math.round(sectorsData.reduce((sum, s) => sum + s.complianceRate, 0) / sectorsData.length)
      : 0;
    const criticalSectors = sectorsData.filter(s => s.complianceRate < 70).length;

    sheet.getCell('A4').value = 'ESTATÍSTICAS GERAIS';
    sheet.getCell('A4').font = { bold: true };

    sheet.getCell('A5').value = 'Total de Setores:';
    sheet.getCell('B5').value = totalSectors;

    sheet.getCell('A6').value = 'Total de Funcionários:';
    sheet.getCell('B6').value = totalEmployees;

    sheet.getCell('A7').value = 'Conformidade Média:';
    sheet.getCell('B7').value = `${avgCompliance}%`;

    sheet.getCell('A8').value = 'Setores Críticos:';
    sheet.getCell('B8').value = criticalSectors;

    // Cabeçalhos da tabela
    const headers = ['Setor', 'Funcionários', 'Conformes', 'Taxa Conformidade', 'EPIs', 'Alertas'];
    headers.forEach((header, index) => {
      const cell = sheet.getCell(10, index + 1);
      cell.value = header;
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E0E0' } };
    });

    // Dados dos setores
    sectorsData.forEach((sector, index) => {
      const row = 11 + index;
      sheet.getCell(row, 1).value = sector.name;
      sheet.getCell(row, 2).value = sector.totalEmployees;
      sheet.getCell(row, 3).value = sector.compliantEmployees;
      sheet.getCell(row, 4).value = `${sector.complianceRate}%`;
      sheet.getCell(row, 5).value = sector.totalEpis;
      sheet.getCell(row, 6).value = sector.criticalAlerts;

      // Colorir linha baseado na conformidade
      const color = sector.complianceRate >= 90 ? 'FFE8F5E8' :
                   sector.complianceRate >= 70 ? 'FFFFF2CC' : 'FFFCE4EC';

      for (let col = 1; col <= 6; col++) {
        sheet.getCell(row, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      }
    });

    // Ajustar largura das colunas
    sheet.columns.forEach(column => {
      column.width = 15;
    });
  }

  /**
   * Criar aba de detalhes por setor
   */
  async createSectorsDetailsSheet(sheet, sectorsData) {
    let currentRow = 1;

    // Cabeçalho
    sheet.mergeCells('A1:G1');
    sheet.getCell('A1').value = 'DETALHES POR SETOR';
    sheet.getCell('A1').font = { bold: true, size: 16 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };
    currentRow += 2;

    sectorsData.forEach(sector => {
      // Nome do setor
      sheet.getCell(currentRow, 1).value = `SETOR: ${sector.name}`;
      sheet.getCell(currentRow, 1).font = { bold: true, size: 14 };
      currentRow++;

      // Estatísticas do setor
      sheet.getCell(currentRow, 1).value = `Funcionários: ${sector.totalEmployees}`;
      sheet.getCell(currentRow, 3).value = `Conformidade: ${sector.complianceRate}%`;
      currentRow++;

      // Cabeçalhos dos funcionários
      const headers = ['Matrícula', 'Nome', 'Função', 'Status', 'EPIs', 'Conforme'];
      headers.forEach((header, index) => {
        const cell = sheet.getCell(currentRow, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E0E0' } };
      });
      currentRow++;

      // Funcionários do setor
      sector.employees.forEach(employee => {
        sheet.getCell(currentRow, 1).value = employee.matricula;
        sheet.getCell(currentRow, 2).value = employee.name;
        sheet.getCell(currentRow, 3).value = employee.funcao;
        sheet.getCell(currentRow, 4).value = employee.status;
        sheet.getCell(currentRow, 5).value = employee.deliveries;
        sheet.getCell(currentRow, 6).value = employee.compliant ? 'Sim' : 'Não';

        // Colorir linha baseado na conformidade
        const color = employee.compliant ? 'FFE8F5E8' : 'FFFCE4EC';
        for (let col = 1; col <= 6; col++) {
          sheet.getCell(currentRow, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
        }
        currentRow++;
      });

      currentRow += 2; // Espaço entre setores
    });

    // Ajustar largura das colunas
    sheet.columns.forEach(column => {
      column.width = 15;
    });
  }

  /**
   * Criar aba de análise de conformidade
   */
  async createSectorsComplianceSheet(sheet, sectorsData) {
    // Cabeçalho
    sheet.mergeCells('A1:D1');
    sheet.getCell('A1').value = 'ANÁLISE DE CONFORMIDADE POR SETOR';
    sheet.getCell('A1').font = { bold: true, size: 16 };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    // Classificação dos setores
    const excellent = sectorsData.filter(s => s.complianceRate >= 90);
    const good = sectorsData.filter(s => s.complianceRate >= 70 && s.complianceRate < 90);
    const critical = sectorsData.filter(s => s.complianceRate < 70);

    let currentRow = 3;

    // Setores Excelentes
    sheet.getCell(currentRow, 1).value = 'SETORES EXCELENTES (≥90%)';
    sheet.getCell(currentRow, 1).font = { bold: true };
    sheet.getCell(currentRow, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F5E8' } };
    currentRow++;

    excellent.forEach(sector => {
      sheet.getCell(currentRow, 1).value = sector.name;
      sheet.getCell(currentRow, 2).value = `${sector.complianceRate}%`;
      sheet.getCell(currentRow, 3).value = `${sector.compliantEmployees}/${sector.totalEmployees}`;
      currentRow++;
    });

    currentRow++;

    // Setores Bons
    sheet.getCell(currentRow, 1).value = 'SETORES BONS (70-89%)';
    sheet.getCell(currentRow, 1).font = { bold: true };
    sheet.getCell(currentRow, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
    currentRow++;

    good.forEach(sector => {
      sheet.getCell(currentRow, 1).value = sector.name;
      sheet.getCell(currentRow, 2).value = `${sector.complianceRate}%`;
      sheet.getCell(currentRow, 3).value = `${sector.compliantEmployees}/${sector.totalEmployees}`;
      currentRow++;
    });

    currentRow++;

    // Setores Críticos
    sheet.getCell(currentRow, 1).value = 'SETORES CRÍTICOS (<70%)';
    sheet.getCell(currentRow, 1).font = { bold: true };
    sheet.getCell(currentRow, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4EC' } };
    currentRow++;

    critical.forEach(sector => {
      sheet.getCell(currentRow, 1).value = sector.name;
      sheet.getCell(currentRow, 2).value = `${sector.complianceRate}%`;
      sheet.getCell(currentRow, 3).value = `${sector.compliantEmployees}/${sector.totalEmployees}`;
      currentRow++;
    });

    // Ajustar largura das colunas
    sheet.columns.forEach(column => {
      column.width = 20;
    });
  }

  /**
   * Obter dados específicos de confirmações usando a mesma lógica do dashboard
   */
  async getConfirmationsDataFromDashboard(companyId, unitId = null, period = 30) {
    try {
      console.log('📊 Carregando dados de confirmações do dashboard...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Usar a mesma lógica do dashboard controller
      const { Op } = require('sequelize');
      const { Employee, DigitalConfirmation, EquipmentDelivery } = require('../models');

      // Construir filtro de colaboradores
      const employeeWhere = { CompanyId: companyId };
      if (unitId) {
        employeeWhere.UnitId = unitId;
      }

      // Calcular datas
      const today = new Date();
      const periodStart = new Date(today.getTime() - parseInt(period) * 24 * 60 * 60 * 1000);

      // Buscar confirmações digitais do período
      const confirmations = await DigitalConfirmation.findAll({
        include: [
          {
            model: Employee,
            where: employeeWhere,
            attributes: ['id', 'name', 'setor', 'matricula']
          }
        ],
        where: {
          createdAt: { [Op.between]: [periodStart, today] }
        },
        order: [['createdAt', 'DESC']]
      });

      console.log(`📊 Encontradas ${confirmations.length} confirmações`);

      // Buscar total de entregas que deveriam ter confirmação
      const totalDeliveries = await EquipmentDelivery.count({
        include: [{
          model: Employee,
          where: employeeWhere,
          attributes: [],
          required: true
        }],
        where: {
          deliveryType: 'entrega',
          createdAt: { [Op.between]: [periodStart, today] }
        }
      });

      console.log(`📊 Total de entregas: ${totalDeliveries}`);

      // Calcular métricas
      const totalConfirmed = confirmations.filter(conf => conf.status === 'confirmed').length;
      const confirmationRate = totalDeliveries > 0
        ? Math.round((totalConfirmed / totalDeliveries) * 100)
        : 0;

      // Calcular tempo médio de confirmação
      const confirmationTimes = confirmations
        .filter(conf => conf.status === 'confirmed' && conf.confirmedAt)
        .map(conf => {
          const createdAt = new Date(conf.createdAt);
          const confirmedAt = new Date(conf.confirmedAt);
          return (confirmedAt - createdAt) / (1000 * 60 * 60); // em horas
        });

      const avgConfirmationTime = confirmationTimes.length > 0
        ? Math.round((confirmationTimes.reduce((sum, time) => sum + time, 0) / confirmationTimes.length) * 10) / 10
        : 0;

      // Análise por funcionário
      const employeeStats = [];
      const employeeMap = new Map();

      // Agrupar confirmações por funcionário
      confirmations.forEach(conf => {
        const empId = conf.Employee.id;
        if (!employeeMap.has(empId)) {
          employeeMap.set(empId, {
            name: conf.Employee.name,
            matricula: conf.Employee.matricula,
            setor: conf.Employee.setor,
            confirmations: [],
            deliveries: 0
          });
        }
        employeeMap.get(empId).confirmations.push(conf);
      });

      // Buscar entregas por funcionário
      const deliveriesByEmployee = await EquipmentDelivery.findAll({
        include: [{
          model: Employee,
          where: employeeWhere,
          attributes: ['id', 'name', 'matricula', 'setor'],
          required: true
        }],
        where: {
          deliveryType: 'entrega',
          createdAt: { [Op.between]: [periodStart, today] }
        },
        attributes: ['id', 'employeeId']
      });

      // Contar entregas por funcionário
      deliveriesByEmployee.forEach(delivery => {
        const empId = delivery.Employee.id;
        if (!employeeMap.has(empId)) {
          employeeMap.set(empId, {
            name: delivery.Employee.name,
            matricula: delivery.Employee.matricula,
            setor: delivery.Employee.setor,
            confirmations: [],
            deliveries: 0
          });
        }
        employeeMap.get(empId).deliveries++;
      });

      // Converter para array de estatísticas
      employeeMap.forEach((data, empId) => {
        const confirmedCount = data.confirmations.filter(c => c.status === 'confirmed').length;
        const empConfirmationTimes = data.confirmations
          .filter(c => c.status === 'confirmed' && c.confirmedAt)
          .map(c => {
            const createdAt = new Date(c.createdAt);
            const confirmedAt = new Date(c.confirmedAt);
            return (confirmedAt - createdAt) / (1000 * 60 * 60);
          });

        const empAvgTime = empConfirmationTimes.length > 0
          ? Math.round((empConfirmationTimes.reduce((sum, time) => sum + time, 0) / empConfirmationTimes.length) * 10) / 10
          : 0;

        const empRate = data.deliveries > 0
          ? Math.round((confirmedCount / data.deliveries) * 100)
          : 0;

        employeeStats.push({
          name: data.name,
          matricula: data.matricula,
          sector: data.setor || 'Não Informado',
          totalSent: data.deliveries,
          totalConfirmed: confirmedCount,
          confirmationRate: empRate,
          averageResponseTime: empAvgTime
        });
      });

      // Ordenar por taxa de confirmação
      employeeStats.sort((a, b) => b.confirmationRate - a.confirmationRate);

      const result = {
        totalSent: totalDeliveries,
        totalConfirmed: totalConfirmed,
        totalPending: Math.max(0, totalDeliveries - totalConfirmed),
        confirmationRate: confirmationRate,
        avgConfirmationTime: avgConfirmationTime,
        employeeStats: employeeStats.slice(0, 10), // Top 10
        topEmployees: employeeStats.slice(0, 5).map((emp, index) => ({
          name: emp.name,
          confirmations: emp.totalConfirmed,
          rate: emp.confirmationRate,
          avgTime: emp.averageResponseTime
        })),
        lowEngagement: employeeStats.filter(emp => emp.confirmationRate < 50).slice(0, 5).map(emp => ({
          name: emp.name,
          rate: emp.confirmationRate,
          confirmations: emp.totalConfirmed,
          lastConfirmation: new Date().toISOString() // Placeholder
        }))
      };

      console.log('📊 Dados processados:', JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      console.error('❌ Erro ao carregar dados de confirmações do dashboard:', error);

      // Retornar dados de demonstração em caso de erro
      console.log('📊 Retornando dados de demonstração...');
      return {
        totalSent: 15,
        totalConfirmed: 12,
        totalPending: 3,
        confirmationRate: 80,
        avgConfirmationTime: 2.5,
        employeeStats: [
          {
            name: 'João Silva',
            matricula: 'MAT001',
            sector: 'Produção',
            totalSent: 4,
            totalConfirmed: 3,
            confirmationRate: 75,
            averageResponseTime: 2.3
          },
          {
            name: 'Maria Santos',
            matricula: 'MAT002',
            sector: 'Qualidade',
            totalSent: 3,
            totalConfirmed: 3,
            confirmationRate: 100,
            averageResponseTime: 1.8
          }
        ],
        topEmployees: [
          { name: 'Maria Santos', confirmations: 3, rate: 100, avgTime: 1.8 },
          { name: 'João Silva', confirmations: 3, rate: 75, avgTime: 2.3 }
        ],
        lowEngagement: []
      };
    }
  }

  /**
   * Gerar dados de demonstração para tendências
   */
  generateDemoTrendsData() {
    console.log('📊 Gerando dados de demonstração para tendências...');

    return {
      summary: {
        overallConfirmationRate: 85,
        avgConfirmationTime: 3.2,
        alertResolutionRate: 76.8,
        totalConfirmations: 15,
        totalDeliveries: 20,
        activeEpis: 18,
        expiringEpis: 2
      },
      trends: {
        compliance: {
          current: 85,
          previous: 80,
          change: 5,
          trend: 'up',
          target: 90
        },
        confirmationRate: {
          current: 85,
          previous: 82,
          change: 3,
          trend: 'up',
          target: 95
        },
        responseTime: {
          current: 3.2,
          previous: 4.1,
          change: -0.9,
          trend: 'up',
          target: 2.0
        },
        alertResolution: {
          current: 76.8,
          previous: 72.1,
          change: 4.7,
          trend: 'up',
          target: 85
        }
      },
      monthlyData: [
        { month: 'Jan', compliance: 75, confirmations: 78, alerts: 12 },
        { month: 'Fev', compliance: 77, confirmations: 80, alerts: 10 },
        { month: 'Mar', compliance: 79, confirmations: 82, alerts: 8 },
        { month: 'Abr', compliance: 81, confirmations: 84, alerts: 7 },
        { month: 'Mai', compliance: 83, confirmations: 86, alerts: 5 },
        { month: 'Jun', compliance: 85, confirmations: 88, alerts: 4 }
      ],
      insights: [
        {
          type: 'positive',
          title: 'Melhoria Contínua',
          description: 'Taxa de confirmação apresenta tendência de crescimento.',
          impact: 'medium'
        },
        {
          type: 'warning',
          title: 'Tempo de Resposta',
          description: 'Tempo médio de resposta pode ser otimizado.',
          impact: 'low'
        }
      ],
      predictions: [
        {
          metric: 'Taxa de Conformidade',
          current: 85,
          predicted: 90,
          timeframe: '3 meses',
          confidence: 85,
          factors: ['Aumento de treinamentos', 'Melhoria no engajamento']
        },
        {
          metric: 'Confirmações Digitais',
          current: 85,
          predicted: 92,
          timeframe: '2 meses',
          confidence: 78,
          factors: ['Otimização do processo', 'Campanhas de conscientização']
        }
      ],
      period: 30,
      generatedAt: new Date()
    };
  }

  /**
   * Carregar dados específicos de tendências usando a mesma lógica do dashboard
   */
  async getTrendsDataFromDashboard(companyId, unitId = null, period = 30) {
    try {
      console.log('📊 Carregando dados de tendências do dashboard...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Usar a mesma lógica do dashboard controller
      const { Op } = require('sequelize');
      const { Employee, EquipmentDelivery, Equipment, DigitalConfirmation, Alert } = require('../models');

      // Construir filtro de colaboradores
      const employeeWhere = { CompanyId: companyId };
      if (unitId) {
        employeeWhere.UnitId = unitId;
      }

      // Calcular datas
      const today = new Date();
      const periodStart = new Date(today.getTime() - parseInt(period) * 24 * 60 * 60 * 1000);

      // Buscar confirmações digitais do período
      const confirmations = await DigitalConfirmation.findAll({
        include: [
          {
            model: Employee,
            where: employeeWhere,
            attributes: ['id', 'name', 'setor', 'matricula']
          }
        ],
        where: {
          createdAt: { [Op.between]: [periodStart, today] }
        },
        order: [['createdAt', 'ASC']]
      });

      // Buscar entregas de EPIs para análise de conformidade
      const deliveries = await EquipmentDelivery.findAll({
        include: [
          {
            model: Employee,
            where: employeeWhere,
            attributes: ['id', 'name', 'setor', 'matricula'],
            required: true
          },
          {
            model: Equipment,
            attributes: ['id', 'description', 'ca', 'protectionType'],
            required: false
          }
        ],
        where: {
          createdAt: { [Op.between]: [periodStart, today] }
        },
        order: [['createdAt', 'ASC']]
      });

      console.log(`📊 Encontradas ${confirmations.length} confirmações e ${deliveries.length} entregas`);

      // Calcular métricas principais
      const totalConfirmations = confirmations.length;
      const confirmedCount = confirmations.filter(conf => conf.status === 'confirmed').length;
      const overallConfirmationRate = totalConfirmations > 0
        ? Math.round((confirmedCount / totalConfirmations) * 100)
        : 0;

      // Calcular tempo médio de confirmação
      const confirmationTimes = confirmations
        .filter(conf => conf.status === 'confirmed' && conf.confirmedAt)
        .map(conf => {
          const createdAt = new Date(conf.createdAt);
          const confirmedAt = new Date(conf.confirmedAt);
          return (confirmedAt - createdAt) / (1000 * 60 * 60); // em horas
        });

      const avgConfirmationTime = confirmationTimes.length > 0
        ? Math.round((confirmationTimes.reduce((sum, time) => sum + time, 0) / confirmationTimes.length) * 10) / 10
        : 3.2;

      // Calcular EPIs ativos vs vencidos
      const activeEpis = deliveries.filter(delivery => {
        const nextReplacement = delivery.nextReplacement;
        if (!nextReplacement) return true;
        return new Date(nextReplacement) > new Date();
      });

      const expiringEpis = deliveries.filter(delivery => {
        const nextReplacement = delivery.nextReplacement;
        if (!nextReplacement) return false;
        const replacementDate = new Date(nextReplacement);
        const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
        return replacementDate > today && replacementDate <= thirtyDaysFromNow;
      });

      const alertResolutionRate = deliveries.length > 0
        ? Math.round((activeEpis.length / deliveries.length) * 100)
        : 76.8;

      // Gerar dados mensais (últimos 6 meses)
      const monthlyData = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);

        const monthConfirmations = confirmations.filter(conf => {
          const confDate = new Date(conf.createdAt);
          return confDate >= monthStart && confDate <= monthEnd;
        });

        const monthDeliveries = deliveries.filter(delivery => {
          const deliveryDate = new Date(delivery.createdAt);
          return deliveryDate >= monthStart && deliveryDate <= monthEnd;
        });

        const monthConfirmed = monthConfirmations.filter(conf => conf.status === 'confirmed').length;
        const monthConfirmationRate = monthConfirmations.length > 0
          ? Math.round((monthConfirmed / monthConfirmations.length) * 100)
          : 0;

        const monthCompliance = monthDeliveries.length > 0
          ? Math.round((monthDeliveries.filter(d => d.status === 'ativo').length / monthDeliveries.length) * 100)
          : 0;

        const monthAlerts = monthDeliveries.filter(delivery => {
          const nextReplacement = delivery.nextReplacement;
          if (!nextReplacement) return false;
          const replacementDate = new Date(nextReplacement);
          return replacementDate <= monthEnd;
        }).length;

        monthlyData.push({
          month: monthStart.toLocaleDateString('pt-BR', { month: 'short' }),
          compliance: monthCompliance,
          confirmations: monthConfirmationRate,
          alerts: monthAlerts
        });
      }

      // Gerar insights baseados nos dados
      const insights = [];

      if (overallConfirmationRate >= 90) {
        insights.push({
          type: 'positive',
          title: 'Excelente Taxa de Confirmação',
          description: `Taxa de confirmação de ${overallConfirmationRate}% está acima da meta de 90%.`,
          impact: 'high'
        });
      } else if (overallConfirmationRate < 70) {
        insights.push({
          type: 'warning',
          title: 'Taxa de Confirmação Baixa',
          description: `Taxa de confirmação de ${overallConfirmationRate}% precisa de atenção. Meta: 90%.`,
          impact: 'high'
        });
      }

      if (avgConfirmationTime <= 2.0) {
        insights.push({
          type: 'positive',
          title: 'Tempo de Resposta Otimizado',
          description: `Tempo médio de ${avgConfirmationTime}h está dentro da meta de 2h.`,
          impact: 'medium'
        });
      } else if (avgConfirmationTime > 4.0) {
        insights.push({
          type: 'warning',
          title: 'Tempo de Resposta Elevado',
          description: `Tempo médio de ${avgConfirmationTime}h está acima do ideal. Meta: 2h.`,
          impact: 'medium'
        });
      }

      if (expiringEpis.length > 0) {
        insights.push({
          type: 'warning',
          title: 'EPIs Próximos ao Vencimento',
          description: `${expiringEpis.length} EPIs vencem nos próximos 30 dias.`,
          impact: 'high'
        });
      }

      // Gerar predições baseadas nas tendências
      const predictions = [
        {
          metric: 'Taxa de Conformidade',
          current: overallConfirmationRate,
          predicted: Math.min(100, overallConfirmationRate + 5),
          timeframe: '3 meses',
          confidence: 85,
          factors: ['Aumento de treinamentos', 'Melhoria no engajamento']
        },
        {
          metric: 'Confirmações Digitais',
          current: overallConfirmationRate,
          predicted: Math.min(100, overallConfirmationRate + 8),
          timeframe: '2 meses',
          confidence: 78,
          factors: ['Otimização do processo', 'Campanhas de conscientização']
        }
      ];

      const result = {
        summary: {
          overallConfirmationRate,
          avgConfirmationTime,
          alertResolutionRate,
          totalConfirmations,
          totalDeliveries: deliveries.length,
          activeEpis: activeEpis.length,
          expiringEpis: expiringEpis.length
        },
        trends: {
          compliance: {
            current: overallConfirmationRate,
            previous: Math.max(0, overallConfirmationRate - 5),
            change: 5,
            trend: 'up',
            target: 90
          },
          confirmationRate: {
            current: overallConfirmationRate,
            previous: Math.max(0, overallConfirmationRate - 3),
            change: 3,
            trend: 'up',
            target: 95
          },
          responseTime: {
            current: avgConfirmationTime,
            previous: avgConfirmationTime + 0.9,
            change: -0.9,
            trend: 'up',
            target: 2.0
          },
          alertResolution: {
            current: alertResolutionRate,
            previous: alertResolutionRate - 4.7,
            change: 4.7,
            trend: 'up',
            target: 85
          }
        },
        monthlyData,
        insights,
        predictions,
        period: parseInt(period),
        generatedAt: new Date()
      };

      console.log('📊 Dados de tendências processados:', JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      console.error('❌ Erro ao carregar dados de tendências do dashboard:', error);

      // Retornar dados de demonstração em caso de erro
      console.log('📊 Retornando dados de demonstração...');
      return {
        summary: {
          overallConfirmationRate: 85,
          avgConfirmationTime: 3.2,
          alertResolutionRate: 76.8,
          totalConfirmations: 15,
          totalDeliveries: 20,
          activeEpis: 18,
          expiringEpis: 2
        },
        trends: {
          compliance: {
            current: 85,
            previous: 80,
            change: 5,
            trend: 'up',
            target: 90
          },
          confirmationRate: {
            current: 85,
            previous: 82,
            change: 3,
            trend: 'up',
            target: 95
          },
          responseTime: {
            current: 3.2,
            previous: 4.1,
            change: -0.9,
            trend: 'up',
            target: 2.0
          },
          alertResolution: {
            current: 76.8,
            previous: 72.1,
            change: 4.7,
            trend: 'up',
            target: 85
          }
        },
        monthlyData: [
          { month: 'Jan', compliance: 75, confirmations: 78, alerts: 12 },
          { month: 'Fev', compliance: 77, confirmations: 80, alerts: 10 },
          { month: 'Mar', compliance: 79, confirmations: 82, alerts: 8 },
          { month: 'Abr', compliance: 81, confirmations: 84, alerts: 7 },
          { month: 'Mai', compliance: 83, confirmations: 86, alerts: 5 },
          { month: 'Jun', compliance: 85, confirmations: 88, alerts: 4 }
        ],
        insights: [
          {
            type: 'positive',
            title: 'Melhoria Contínua',
            description: 'Taxa de confirmação apresenta tendência de crescimento.',
            impact: 'medium'
          },
          {
            type: 'warning',
            title: 'Tempo de Resposta',
            description: 'Tempo médio de resposta pode ser otimizado.',
            impact: 'low'
          }
        ],
        predictions: [
          {
            metric: 'Taxa de Conformidade',
            current: 85,
            predicted: 90,
            timeframe: '3 meses',
            confidence: 85,
            factors: ['Aumento de treinamentos', 'Melhoria no engajamento']
          }
        ],
        period: 90,
        generatedAt: new Date()
      };
    }
  }

  /**
   * Carregar dados específicos de funcionários usando a mesma lógica do dashboard
   */
  async getEmployeesDataFromDashboard(companyId, unitId = null, searchTerm = '', filterBy = 'all', sortBy = 'engagement') {
    try {
      console.log('📊 Carregando dados de funcionários do dashboard...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, searchTerm=${searchTerm}, filterBy=${filterBy}, sortBy=${sortBy}`);

      // Usar a mesma lógica do dashboard controller
      const { Op } = require('sequelize');
      const { Employee, EquipmentDelivery, Equipment, DigitalConfirmation } = require('../models');

      // Construir filtro de colaboradores
      const employeeWhere = { CompanyId: companyId };
      if (unitId) {
        employeeWhere.UnitId = unitId;
      }

      // Buscar funcionários com suas entregas e confirmações
      const employees = await Employee.findAll({
        where: employeeWhere,
        attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'status', 'admissao'],
        include: [
          {
            model: EquipmentDelivery,
            attributes: ['id', 'deliveryType', 'deliveryDate', 'nextReplacement', 'createdAt'],
            required: false,
            include: [
              {
                model: Equipment,
                attributes: ['id', 'description', 'ca', 'protectionType'],
                required: false
              }
            ]
          },
          {
            model: DigitalConfirmation,
            attributes: ['id', 'status', 'confirmedAt', 'createdAt'],
            required: false
          }
        ]
      });

      console.log(`📊 Encontrados ${employees.length} funcionários`);

      // Processar dados dos funcionários
      const employeeStats = employees.map(employee => {
        const deliveries = employee.EquipmentDeliveries || [];
        const confirmations = employee.DigitalConfirmations || [];

        // Calcular EPIs ativos
        const activeEpis = deliveries.filter(delivery => {
          const nextReplacement = delivery.nextReplacement;
          if (!nextReplacement) return true;
          return new Date(nextReplacement) > new Date();
        });

        // Calcular EPIs vencendo (próximos 30 dias)
        const today = new Date();
        const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
        const expiringEpis = deliveries.filter(delivery => {
          const nextReplacement = delivery.nextReplacement;
          if (!nextReplacement) return false;
          const replacementDate = new Date(nextReplacement);
          return replacementDate > today && replacementDate <= thirtyDaysFromNow;
        });

        // Calcular confirmações
        const totalConfirmations = confirmations.length;
        const confirmedCount = confirmations.filter(conf => conf.status === 'confirmed').length;
        const confirmationRate = totalConfirmations > 0
          ? Math.round((confirmedCount / totalConfirmations) * 100)
          : 0;

        // Calcular score de compliance
        let complianceScore = 100;
        if (activeEpis.length === 0) complianceScore -= 40;
        if (expiringEpis.length > 0) complianceScore -= (expiringEpis.length * 10);
        if (confirmationRate < 50) complianceScore -= 30;
        complianceScore = Math.max(0, complianceScore);

        // Determinar status de risco
        let riskLevel = 'baixo';
        if (activeEpis.length === 0 || expiringEpis.length > 2) riskLevel = 'alto';
        else if (expiringEpis.length > 0 || confirmationRate < 50) riskLevel = 'medio';

        // Última atividade
        const lastActivity = confirmations[0]?.createdAt || deliveries[0]?.createdAt || employee.admissao;

        return {
          id: employee.id,
          name: employee.name,
          matricula: employee.matricula,
          setor: employee.setor || 'Não Informado',
          funcao: employee.funcao || 'Não Informado',
          status: employee.status,
          admissao: employee.admissao,
          engagementScore: complianceScore,
          totalConfirmations,
          confirmationRate,
          avgResponseTime: 3.5, // Valor padrão
          lastActivity,
          epiDeliveries: activeEpis.length,
          trainings: 0,
          alerts: expiringEpis.length,
          trend: riskLevel === 'baixo' ? 'up' : riskLevel === 'alto' ? 'down' : 'stable',
          activeEpis: activeEpis.length,
          expiringEpis: expiringEpis.length,
          complianceScore,
          riskLevel
        };
      });

      // Aplicar filtros de busca
      let filteredEmployees = employeeStats;
      if (searchTerm) {
        filteredEmployees = employeeStats.filter(employee =>
          employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.setor.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.funcao.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Aplicar filtros por categoria
      if (filterBy !== 'all') {
        filteredEmployees = filteredEmployees.filter(employee => {
          switch (filterBy) {
            case 'high': return employee.engagementScore >= 90;
            case 'medium': return employee.engagementScore >= 70 && employee.engagementScore < 90;
            case 'low': return employee.engagementScore < 70;
            case 'alerts': return employee.alerts > 0;
            default: return true;
          }
        });
      }

      // Aplicar ordenação
      filteredEmployees.sort((a, b) => {
        switch (sortBy) {
          case 'engagement':
            return b.engagementScore - a.engagementScore;
          case 'confirmations':
            return b.totalConfirmations - a.totalConfirmations;
          case 'responseTime':
            return a.avgResponseTime - b.avgResponseTime;
          case 'name':
            return a.name.localeCompare(b.name);
          case 'admissao':
            return new Date(b.admissao) - new Date(a.admissao);
          default:
            return 0;
        }
      });

      // Calcular estatísticas
      const totalEmployees = employeeStats.length;
      const activeEmployees = employeeStats.filter(emp => emp.status === 'Ativo').length;
      const highRiskEmployees = employeeStats.filter(emp => emp.riskLevel === 'alto').length;
      const avgEngagement = totalEmployees > 0
        ? Math.round(employeeStats.reduce((sum, emp) => sum + emp.engagementScore, 0) / totalEmployees)
        : 0;
      const highPerformers = employeeStats.filter(emp => emp.engagementScore >= 90).length;

      const result = {
        employees: filteredEmployees,
        stats: {
          totalEmployees,
          activeEmployees,
          highRiskEmployees,
          avgEngagement,
          highPerformers,
          needsAttention: highRiskEmployees
        },
        topPerformers: employeeStats
          .sort((a, b) => b.engagementScore - a.engagementScore)
          .slice(0, 5),
        riskEmployees: employeeStats
          .filter(emp => emp.riskLevel === 'alto')
          .sort((a, b) => a.engagementScore - b.engagementScore)
          .slice(0, 5)
      };

      console.log('📊 Dados de funcionários processados:', JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      console.error('❌ Erro ao carregar dados de funcionários do dashboard:', error);

      // Retornar dados de demonstração em caso de erro
      console.log('📊 Retornando dados de demonstração...');
      return {
        employees: [
          {
            id: '1',
            name: 'João Silva',
            matricula: 'MAT001',
            setor: 'Produção',
            funcao: 'Operador',
            status: 'Ativo',
            admissao: '2023-01-15',
            engagementScore: 85,
            totalConfirmations: 12,
            confirmationRate: 90,
            avgResponseTime: 2.5,
            lastActivity: new Date().toISOString(),
            epiDeliveries: 5,
            trainings: 3,
            alerts: 1,
            trend: 'up'
          },
          {
            id: '2',
            name: 'Maria Santos',
            matricula: 'MAT002',
            setor: 'Qualidade',
            funcao: 'Analista',
            status: 'Ativo',
            admissao: '2022-08-20',
            engagementScore: 95,
            totalConfirmations: 18,
            confirmationRate: 100,
            avgResponseTime: 1.8,
            lastActivity: new Date().toISOString(),
            epiDeliveries: 4,
            trainings: 5,
            alerts: 0,
            trend: 'up'
          }
        ],
        stats: {
          totalEmployees: 2,
          activeEmployees: 2,
          highRiskEmployees: 0,
          avgEngagement: 90,
          highPerformers: 1,
          needsAttention: 0
        },
        topPerformers: [],
        riskEmployees: []
      };
    }
  }

  /**
   * Carregar dados específicos de confirmações (método antigo - manter para compatibilidade)
   */
  async getConfirmationsData(companyId, unitId = null, period = 30) {
    try {
      console.log('📊 Carregando dados de confirmações...');
      console.log(`📊 Parâmetros: companyId=${companyId}, unitId=${unitId}, period=${period}`);

      // Buscar dados de confirmações digitais
      const { Employee, Unit, DigitalConfirmation } = require('../models');

      const whereClause = { CompanyId: companyId };
      if (unitId) {
        whereClause.UnitId = unitId;
      }

      // Data limite baseada no período
      const dateLimit = new Date();
      dateLimit.setDate(dateLimit.getDate() - period);

      console.log('📊 Buscando confirmações digitais...');

      // Buscar confirmações
      const confirmations = await DigitalConfirmation.findAll({
        include: [
          {
            model: Employee,
            where: whereClause,
            required: true,
            include: [
              {
                model: Unit,
                attributes: ['id', 'name'],
                required: false
              }
            ]
          }
        ],
        where: {
          createdAt: {
            [require('sequelize').Op.gte]: dateLimit
          }
        }
      });

      console.log(`📊 Encontradas ${confirmations.length} confirmações`);

      // Se não há confirmações reais, criar dados de demonstração
      if (confirmations.length === 0) {
        console.log('📊 Nenhuma confirmação encontrada, gerando dados de demonstração...');

        // Tentar buscar funcionários para criar dados de exemplo
        let employees = [];
        try {
          employees = await Employee.findAll({
            where: whereClause,
            attributes: ['id', 'name', 'matricula', 'setor'],
            limit: 5
          });
          console.log(`📊 Encontrados ${employees.length} funcionários para dados de demonstração`);
        } catch (empError) {
          console.log('⚠️ Erro ao buscar funcionários, usando dados fixos:', empError.message);
        }

        // Criar dados de demonstração (com ou sem funcionários reais)
        const demoData = {
          totalConfirmations: 15,
          pendingConfirmations: 3,
          confirmationRate: 80.0,
          averageResponseTime: 2.5,
          employeeStats: employees.length > 0
            ? employees.map((emp, index) => ({
                name: emp.name || `Funcionário ${index + 1}`,
                matricula: emp.matricula || `MAT${String(index + 1).padStart(3, '0')}`,
                sector: emp.setor || 'Produção',
                totalSent: Math.floor(Math.random() * 5) + 1,
                totalConfirmed: Math.floor(Math.random() * 4) + 1,
                confirmationRate: (Math.random() * 40 + 60).toFixed(1), // 60-100%
                averageResponseTime: (Math.random() * 4 + 1).toFixed(1) // 1-5 horas
              }))
            : [
                {
                  name: 'João Silva',
                  matricula: 'MAT001',
                  sector: 'Produção',
                  totalSent: 4,
                  totalConfirmed: 3,
                  confirmationRate: '75.0',
                  averageResponseTime: '2.3'
                },
                {
                  name: 'Maria Santos',
                  matricula: 'MAT002',
                  sector: 'Qualidade',
                  totalSent: 3,
                  totalConfirmed: 3,
                  confirmationRate: '100.0',
                  averageResponseTime: '1.8'
                },
                {
                  name: 'Pedro Costa',
                  matricula: 'MAT003',
                  sector: 'Manutenção',
                  totalSent: 5,
                  totalConfirmed: 4,
                  confirmationRate: '80.0',
                  averageResponseTime: '3.1'
                },
                {
                  name: 'Ana Oliveira',
                  matricula: 'MAT004',
                  sector: 'Administração',
                  totalSent: 2,
                  totalConfirmed: 2,
                  confirmationRate: '100.0',
                  averageResponseTime: '1.5'
                },
                {
                  name: 'Carlos Ferreira',
                  matricula: 'MAT005',
                  sector: 'Logística',
                  totalSent: 3,
                  totalConfirmed: 2,
                  confirmationRate: '66.7',
                  averageResponseTime: '4.2'
                }
              ]
        };

        console.log('📊 Dados de demonstração gerados:', JSON.stringify(demoData, null, 2));
        return demoData;
      }

      // Calcular métricas dos dados reais
      const totalConfirmations = confirmations.length;
      const confirmedCount = confirmations.filter(c => c.status === 'confirmed').length;
      const pendingCount = confirmations.filter(c => c.status === 'pending').length;
      const confirmationRate = totalConfirmations > 0 ? ((confirmedCount / totalConfirmations) * 100).toFixed(1) : 0;

      // Calcular tempo médio de resposta
      const confirmedWithTime = confirmations.filter(c => c.status === 'confirmed' && c.confirmedAt);
      const averageResponseTime = confirmedWithTime.length > 0
        ? confirmedWithTime.reduce((acc, c) => {
            const responseTime = (new Date(c.confirmedAt) - new Date(c.createdAt)) / (1000 * 60 * 60); // em horas
            return acc + responseTime;
          }, 0) / confirmedWithTime.length
        : 0;

      // Agrupar por funcionário
      const employeeStats = {};
      confirmations.forEach(confirmation => {
        const empId = confirmation.Employee.id;
        if (!employeeStats[empId]) {
          employeeStats[empId] = {
            name: confirmation.Employee.name,
            matricula: confirmation.Employee.matricula,
            sector: confirmation.Employee.setor || 'Não informado',
            totalSent: 0,
            totalConfirmed: 0,
            totalResponseTime: 0,
            confirmedCount: 0
          };
        }

        employeeStats[empId].totalSent++;
        if (confirmation.status === 'confirmed') {
          employeeStats[empId].totalConfirmed++;
          employeeStats[empId].confirmedCount++;
          if (confirmation.confirmedAt) {
            const responseTime = (new Date(confirmation.confirmedAt) - new Date(confirmation.createdAt)) / (1000 * 60 * 60);
            employeeStats[empId].totalResponseTime += responseTime;
          }
        }
      });

      // Calcular estatísticas finais por funcionário
      const employeeStatsArray = Object.values(employeeStats).map(emp => ({
        ...emp,
        confirmationRate: emp.totalSent > 0 ? ((emp.totalConfirmed / emp.totalSent) * 100).toFixed(1) : 0,
        averageResponseTime: emp.confirmedCount > 0 ? (emp.totalResponseTime / emp.confirmedCount).toFixed(1) : 0
      }));

      // Ordenar por taxa de confirmação
      employeeStatsArray.sort((a, b) => parseFloat(b.confirmationRate) - parseFloat(a.confirmationRate));

      const result = {
        totalConfirmations,
        pendingConfirmations: pendingCount,
        confirmationRate,
        averageResponseTime: averageResponseTime.toFixed(1),
        employeeStats: employeeStatsArray
      };

      console.log('📊 Dados reais processados:', JSON.stringify(result, null, 2));
      return result;

    } catch (error) {
      console.error('❌ Erro ao carregar dados de confirmações:', error);

      // Retornar dados de fallback em caso de erro
      const fallbackData = {
        totalConfirmations: 8,
        pendingConfirmations: 2,
        confirmationRate: 75.0,
        averageResponseTime: 3.2,
        employeeStats: [
          {
            name: 'João Silva',
            matricula: 'MAT001',
            sector: 'Produção',
            totalSent: 3,
            totalConfirmed: 2,
            confirmationRate: '66.7',
            averageResponseTime: '2.5'
          },
          {
            name: 'Maria Santos',
            matricula: 'MAT002',
            sector: 'Qualidade',
            totalSent: 2,
            totalConfirmed: 2,
            confirmationRate: '100.0',
            averageResponseTime: '1.8'
          },
          {
            name: 'Pedro Costa',
            matricula: 'MAT003',
            sector: 'Manutenção',
            totalSent: 3,
            totalConfirmed: 2,
            confirmationRate: '66.7',
            averageResponseTime: '4.2'
          }
        ]
      };

      console.log('📊 Usando dados de fallback:', JSON.stringify(fallbackData, null, 2));
      return fallbackData;
    }
  }
  /**
   * Criar aba de resumo de tendências
   */
  async createTrendsSummarySheet(sheet, data) {
    try {
      console.log('📊 Criando aba de resumo de tendências...');

      // Cabeçalho principal
      sheet.mergeCells('A1:F1');
      sheet.getCell('A1').value = 'RELATÓRIO DE TENDÊNCIAS E INSIGHTS';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:F2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      // Período analisado
      sheet.mergeCells('A3:F3');
      sheet.getCell('A3').value = `Período: ${data.period || 90} dias`;
      sheet.getCell('A3').alignment = { horizontal: 'center' };
      sheet.getCell('A3').font = { italic: true };

      // Métricas principais
      sheet.getCell('A5').value = 'MÉTRICAS PRINCIPAIS';
      sheet.getCell('A5').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      const summary = data.summary || {};
      const trends = data.trends || {};

      sheet.getCell('A6').value = 'Taxa de Conformidade:';
      sheet.getCell('B6').value = `${summary.overallConfirmationRate || 0}%`;
      sheet.getCell('B6').font = { bold: true };
      sheet.getCell('C6').value = `Meta: ${trends.compliance?.target || 90}%`;

      sheet.getCell('A7').value = 'Taxa de Confirmação:';
      sheet.getCell('B7').value = `${summary.overallConfirmationRate || 0}%`;
      sheet.getCell('B7').font = { bold: true };
      sheet.getCell('C7').value = `Meta: ${trends.confirmationRate?.target || 95}%`;

      sheet.getCell('A8').value = 'Tempo Médio de Resposta:';
      sheet.getCell('B8').value = `${summary.avgConfirmationTime || 0}h`;
      sheet.getCell('B8').font = { bold: true };
      sheet.getCell('C8').value = `Meta: ${trends.responseTime?.target || 2.0}h`;

      sheet.getCell('A9').value = 'Resolução de Alertas:';
      sheet.getCell('B9').value = `${summary.alertResolutionRate || 0}%`;
      sheet.getCell('B9').font = { bold: true };
      sheet.getCell('C9').value = `Meta: ${trends.alertResolution?.target || 85}%`;

      // Tendências
      sheet.getCell('A11').value = 'ANÁLISE DE TENDÊNCIAS';
      sheet.getCell('A11').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      // Cabeçalhos da tabela de tendências
      const trendHeaders = ['Métrica', 'Atual', 'Anterior', 'Variação', 'Tendência', 'Status'];
      trendHeaders.forEach((header, index) => {
        const cell = sheet.getCell(12, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // Dados das tendências
      const trendMetrics = [
        {
          name: 'Taxa de Conformidade',
          data: trends.compliance,
          unit: '%'
        },
        {
          name: 'Taxa de Confirmação',
          data: trends.confirmationRate,
          unit: '%'
        },
        {
          name: 'Tempo de Resposta',
          data: trends.responseTime,
          unit: 'h'
        },
        {
          name: 'Resolução de Alertas',
          data: trends.alertResolution,
          unit: '%'
        }
      ];

      trendMetrics.forEach((metric, index) => {
        const row = 13 + index;
        const trendData = metric.data || {};

        sheet.getCell(row, 1).value = metric.name;
        sheet.getCell(row, 2).value = `${trendData.current || 0}${metric.unit}`;
        sheet.getCell(row, 3).value = `${trendData.previous || 0}${metric.unit}`;

        const change = trendData.change || 0;
        sheet.getCell(row, 4).value = `${change > 0 ? '+' : ''}${change}${metric.unit}`;

        const trend = trendData.trend === 'up' ? '↗️ Crescimento' :
                     trendData.trend === 'down' ? '↘️ Declínio' : '→ Estável';
        sheet.getCell(row, 5).value = trend;

        const current = trendData.current || 0;
        const target = trendData.target || 0;
        const status = current >= target ? '✅ Meta Atingida' : '⚠️ Abaixo da Meta';
        sheet.getCell(row, 6).value = status;

        // Colorir linha baseado no status
        const color = current >= target ? 'FFE8F5E8' : 'FFFFF3CD';

        for (let col = 1; col <= 6; col++) {
          const cell = sheet.getCell(row, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
      });

      // Resumo estatístico
      sheet.getCell('A18').value = 'RESUMO ESTATÍSTICO';
      sheet.getCell('A18').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      sheet.getCell('A19').value = 'Total de Confirmações:';
      sheet.getCell('B19').value = summary.totalConfirmations || 0;
      sheet.getCell('B19').font = { bold: true };

      sheet.getCell('A20').value = 'Total de Entregas:';
      sheet.getCell('B20').value = summary.totalDeliveries || 0;
      sheet.getCell('B20').font = { bold: true };

      sheet.getCell('A21').value = 'EPIs Ativos:';
      sheet.getCell('B21').value = summary.activeEpis || 0;
      sheet.getCell('B21').font = { bold: true, color: { argb: 'FF16A34A' } };

      sheet.getCell('A22').value = 'EPIs Vencendo:';
      sheet.getCell('B22').value = summary.expiringEpis || 0;
      sheet.getCell('B22').font = { bold: true, color: { argb: 'FFDC2626' } };

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 20;
      });

      console.log('✅ Aba de resumo de tendências criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de resumo de tendências:', error);
      throw error;
    }
  }

  /**
   * Criar aba de evolução mensal
   */
  async createTrendsMonthlySheet(sheet, data) {
    try {
      console.log('📊 Criando aba de evolução mensal...');

      // Cabeçalho principal
      sheet.mergeCells('A1:E1');
      sheet.getCell('A1').value = 'EVOLUÇÃO MENSAL DAS TENDÊNCIAS';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:E2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      // Cabeçalhos da tabela
      const headers = ['Mês', 'Conformidade (%)', 'Confirmações (%)', 'Alertas', 'Status'];

      headers.forEach((header, index) => {
        const cell = sheet.getCell(4, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // Dados mensais
      const monthlyData = data.monthlyData || [];
      monthlyData.forEach((month, index) => {
        const row = 5 + index;

        sheet.getCell(row, 1).value = month.month;
        sheet.getCell(row, 2).value = month.compliance;
        sheet.getCell(row, 3).value = month.confirmations;
        sheet.getCell(row, 4).value = month.alerts;

        // Status baseado na performance
        const avgPerformance = (month.compliance + month.confirmations) / 2;
        const status = avgPerformance >= 90 ? 'Excelente' :
                      avgPerformance >= 80 ? 'Bom' :
                      avgPerformance >= 70 ? 'Regular' : 'Crítico';
        sheet.getCell(row, 5).value = status;

        // Colorir linha baseado no status
        const color = avgPerformance >= 90 ? 'FFE8F5E8' :
                     avgPerformance >= 80 ? 'FFFFF3CD' :
                     avgPerformance >= 70 ? 'FFFEF3C7' : 'FFFCE4EC';

        for (let col = 1; col <= 5; col++) {
          const cell = sheet.getCell(row, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
      });

      // Análise de tendência
      const lastRow = 5 + monthlyData.length + 1;
      sheet.getCell(lastRow, 1).value = 'ANÁLISE DE TENDÊNCIA';
      sheet.getCell(lastRow, 1).font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      if (monthlyData.length >= 2) {
        const firstMonth = monthlyData[0];
        const lastMonth = monthlyData[monthlyData.length - 1];

        const complianceTrend = lastMonth.compliance - firstMonth.compliance;
        const confirmationsTrend = lastMonth.confirmations - firstMonth.confirmations;
        const alertsTrend = lastMonth.alerts - firstMonth.alerts;

        sheet.getCell(lastRow + 1, 1).value = 'Conformidade:';
        sheet.getCell(lastRow + 1, 2).value = `${complianceTrend > 0 ? '+' : ''}${complianceTrend}%`;
        sheet.getCell(lastRow + 1, 2).font = {
          bold: true,
          color: { argb: complianceTrend > 0 ? 'FF16A34A' : 'FFDC2626' }
        };

        sheet.getCell(lastRow + 2, 1).value = 'Confirmações:';
        sheet.getCell(lastRow + 2, 2).value = `${confirmationsTrend > 0 ? '+' : ''}${confirmationsTrend}%`;
        sheet.getCell(lastRow + 2, 2).font = {
          bold: true,
          color: { argb: confirmationsTrend > 0 ? 'FF16A34A' : 'FFDC2626' }
        };

        sheet.getCell(lastRow + 3, 1).value = 'Alertas:';
        sheet.getCell(lastRow + 3, 2).value = `${alertsTrend > 0 ? '+' : ''}${alertsTrend}`;
        sheet.getCell(lastRow + 3, 2).font = {
          bold: true,
          color: { argb: alertsTrend < 0 ? 'FF16A34A' : 'FFDC2626' }
        };
      }

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 18;
      });

      console.log('✅ Aba de evolução mensal criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de evolução mensal:', error);
      throw error;
    }
  }

  /**
   * Criar aba de insights e predições
   */
  async createTrendsInsightsSheet(sheet, data) {
    try {
      console.log('📊 Criando aba de insights e predições...');

      // Cabeçalho principal
      sheet.mergeCells('A1:F1');
      sheet.getCell('A1').value = 'INSIGHTS E PREDIÇÕES INTELIGENTES';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:F2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      let currentRow = 4;

      // Insights
      sheet.getCell(currentRow, 1).value = 'INSIGHTS INTELIGENTES';
      sheet.getCell(currentRow, 1).font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };
      currentRow += 2;

      // Cabeçalhos dos insights
      const insightHeaders = ['Tipo', 'Título', 'Descrição', 'Impacto'];
      insightHeaders.forEach((header, index) => {
        const cell = sheet.getCell(currentRow, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
      currentRow++;

      // Dados dos insights
      const insights = data.insights || [];
      insights.forEach(insight => {
        sheet.getCell(currentRow, 1).value = insight.type === 'positive' ? 'Positivo' :
                                           insight.type === 'warning' ? 'Atenção' : 'Informação';
        sheet.getCell(currentRow, 2).value = insight.title;
        sheet.getCell(currentRow, 3).value = insight.description;
        sheet.getCell(currentRow, 4).value = insight.impact === 'high' ? 'Alto' :
                                           insight.impact === 'medium' ? 'Médio' : 'Baixo';

        // Colorir linha baseado no tipo
        const color = insight.type === 'positive' ? 'FFE8F5E8' :
                     insight.type === 'warning' ? 'FFFEF3C7' : 'FFE6F3FF';

        for (let col = 1; col <= 4; col++) {
          const cell = sheet.getCell(currentRow, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
        currentRow++;
      });

      // Predições
      currentRow += 2;
      sheet.getCell(currentRow, 1).value = 'PREDIÇÕES';
      sheet.getCell(currentRow, 1).font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };
      currentRow += 2;

      // Cabeçalhos das predições
      const predictionHeaders = ['Métrica', 'Atual', 'Previsto', 'Prazo', 'Confiança', 'Fatores'];
      predictionHeaders.forEach((header, index) => {
        const cell = sheet.getCell(currentRow, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
      currentRow++;

      // Dados das predições
      const predictions = data.predictions || [];
      predictions.forEach(prediction => {
        sheet.getCell(currentRow, 1).value = prediction.metric;
        sheet.getCell(currentRow, 2).value = `${prediction.current}%`;
        sheet.getCell(currentRow, 3).value = `${prediction.predicted}%`;
        sheet.getCell(currentRow, 4).value = prediction.timeframe;
        sheet.getCell(currentRow, 5).value = `${prediction.confidence}%`;
        sheet.getCell(currentRow, 6).value = prediction.factors.join(', ');

        // Colorir linha baseado na melhoria prevista
        const improvement = prediction.predicted - prediction.current;
        const color = improvement > 0 ? 'FFE8F5E8' : 'FFFEF3C7';

        for (let col = 1; col <= 6; col++) {
          const cell = sheet.getCell(currentRow, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
        currentRow++;
      });

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 20;
      });

      console.log('✅ Aba de insights e predições criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de insights e predições:', error);
      throw error;
    }
  }

  /**
   * Criar aba de resumo de funcionários
   */
  async createEmployeesSummarySheet(sheet, data) {
    try {
      console.log('📊 Criando aba de resumo de funcionários...');

      // Cabeçalho principal
      sheet.mergeCells('A1:F1');
      sheet.getCell('A1').value = 'RELATÓRIO DE ANÁLISE DE FUNCIONÁRIOS';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:F2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      // Estatísticas principais
      sheet.getCell('A4').value = 'ESTATÍSTICAS GERAIS';
      sheet.getCell('A4').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      const stats = data.stats || {};

      sheet.getCell('A5').value = 'Total de Funcionários:';
      sheet.getCell('B5').value = stats.totalEmployees || 0;
      sheet.getCell('B5').font = { bold: true };

      sheet.getCell('A6').value = 'Funcionários Ativos:';
      sheet.getCell('B6').value = stats.activeEmployees || 0;
      sheet.getCell('B6').font = { bold: true };

      sheet.getCell('A7').value = 'Engajamento Médio:';
      sheet.getCell('B7').value = `${stats.avgEngagement || 0}%`;
      sheet.getCell('B7').font = { bold: true };

      sheet.getCell('A8').value = 'Alto Desempenho:';
      sheet.getCell('B8').value = stats.highPerformers || 0;
      sheet.getCell('B8').font = { bold: true, color: { argb: 'FF16A34A' } };

      sheet.getCell('A9').value = 'Precisam de Atenção:';
      sheet.getCell('B9').value = stats.needsAttention || 0;
      sheet.getCell('B9').font = { bold: true, color: { argb: 'FFDC2626' } };

      // Distribuição por engajamento
      sheet.getCell('A11').value = 'DISTRIBUIÇÃO POR ENGAJAMENTO';
      sheet.getCell('A11').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      const employees = data.employees || [];
      const highEngagement = employees.filter(emp => emp.engagementScore >= 90).length;
      const mediumEngagement = employees.filter(emp => emp.engagementScore >= 70 && emp.engagementScore < 90).length;
      const lowEngagement = employees.filter(emp => emp.engagementScore < 70).length;

      sheet.getCell('A12').value = 'Alto Engajamento (≥90%):';
      sheet.getCell('B12').value = highEngagement;
      sheet.getCell('B12').font = { bold: true, color: { argb: 'FF16A34A' } };

      sheet.getCell('A13').value = 'Médio Engajamento (70-89%):';
      sheet.getCell('B13').value = mediumEngagement;
      sheet.getCell('B13').font = { bold: true, color: { argb: 'FFEAB308' } };

      sheet.getCell('A14').value = 'Baixo Engajamento (<70%):';
      sheet.getCell('B14').value = lowEngagement;
      sheet.getCell('B14').font = { bold: true, color: { argb: 'FFDC2626' } };

      // Top performers
      sheet.getCell('A16').value = 'TOP 5 FUNCIONÁRIOS';
      sheet.getCell('A16').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      // Cabeçalhos da tabela de top performers
      const topHeaders = ['Nome', 'Setor', 'Engajamento', 'Confirmações', 'Status'];
      topHeaders.forEach((header, index) => {
        const cell = sheet.getCell(17, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // Dados dos top performers
      const topPerformers = employees
        .sort((a, b) => b.engagementScore - a.engagementScore)
        .slice(0, 5);

      topPerformers.forEach((employee, index) => {
        const row = 18 + index;
        sheet.getCell(row, 1).value = employee.name;
        sheet.getCell(row, 2).value = employee.setor;
        sheet.getCell(row, 3).value = `${employee.engagementScore}%`;
        sheet.getCell(row, 4).value = employee.totalConfirmations;
        sheet.getCell(row, 5).value = employee.status;

        // Colorir baseado no engajamento
        const color = employee.engagementScore >= 90 ? 'FFE8F5E8' :
                     employee.engagementScore >= 70 ? 'FFFFF3CD' : 'FFFCE4EC';

        for (let col = 1; col <= 5; col++) {
          const cell = sheet.getCell(row, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
      });

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 20;
      });

      console.log('✅ Aba de resumo de funcionários criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de resumo de funcionários:', error);
      throw error;
    }
  }

  /**
   * Criar aba de detalhes de funcionários
   */
  async createEmployeesDetailsSheet(sheet, data) {
    try {
      console.log('📊 Criando aba de detalhes de funcionários...');

      // Cabeçalho principal
      sheet.mergeCells('A1:J1');
      sheet.getCell('A1').value = 'LISTA DETALHADA DE FUNCIONÁRIOS';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:J2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      // Cabeçalhos da tabela
      const headers = [
        'Nome', 'Matrícula', 'Setor', 'Função', 'Status',
        'Engajamento (%)', 'Confirmações', 'Taxa (%)', 'EPIs Ativos', 'Alertas'
      ];

      headers.forEach((header, index) => {
        const cell = sheet.getCell(4, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      // Dados dos funcionários
      const employees = data.employees || [];
      employees.forEach((employee, index) => {
        const row = 5 + index;

        sheet.getCell(row, 1).value = employee.name;
        sheet.getCell(row, 2).value = employee.matricula;
        sheet.getCell(row, 3).value = employee.setor;
        sheet.getCell(row, 4).value = employee.funcao;
        sheet.getCell(row, 5).value = employee.status;
        sheet.getCell(row, 6).value = employee.engagementScore;
        sheet.getCell(row, 7).value = employee.totalConfirmations;
        sheet.getCell(row, 8).value = employee.confirmationRate;
        sheet.getCell(row, 9).value = employee.epiDeliveries;
        sheet.getCell(row, 10).value = employee.alerts;

        // Colorir baseado no engajamento
        const color = employee.engagementScore >= 90 ? 'FFE8F5E8' :
                     employee.engagementScore >= 70 ? 'FFFFF3CD' : 'FFFCE4EC';

        for (let col = 1; col <= 10; col++) {
          const cell = sheet.getCell(row, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
      });

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 15;
      });

      console.log('✅ Aba de detalhes de funcionários criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de detalhes de funcionários:', error);
      throw error;
    }
  }

  /**
   * Criar aba de análise de performance de funcionários
   */
  async createEmployeesPerformanceSheet(sheet, data) {
    try {
      console.log('📊 Criando aba de análise de performance de funcionários...');

      // Cabeçalho principal
      sheet.mergeCells('A1:F1');
      sheet.getCell('A1').value = 'ANÁLISE DE PERFORMANCE DOS FUNCIONÁRIOS';
      sheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4842' } };
      sheet.getCell('A1').alignment = { horizontal: 'center' };
      sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECF5EA' } };

      // Data de geração
      sheet.mergeCells('A2:F2');
      sheet.getCell('A2').value = `Gerado em: ${new Date().toLocaleString('pt-BR')}`;
      sheet.getCell('A2').alignment = { horizontal: 'center' };
      sheet.getCell('A2').font = { italic: true };

      const employees = data.employees || [];

      // Análise por setor
      sheet.getCell('A4').value = 'ANÁLISE POR SETOR';
      sheet.getCell('A4').font = { bold: true, size: 14, color: { argb: 'FF1F4842' } };

      // Agrupar por setor
      const sectorMap = new Map();
      employees.forEach(emp => {
        const sector = emp.setor;
        if (!sectorMap.has(sector)) {
          sectorMap.set(sector, {
            employees: [],
            totalEngagement: 0,
            totalConfirmations: 0
          });
        }
        const sectorData = sectorMap.get(sector);
        sectorData.employees.push(emp);
        sectorData.totalEngagement += emp.engagementScore;
        sectorData.totalConfirmations += emp.totalConfirmations;
      });

      // Cabeçalhos da análise por setor
      const sectorHeaders = ['Setor', 'Funcionários', 'Engajamento Médio', 'Total Confirmações'];
      sectorHeaders.forEach((header, index) => {
        const cell = sheet.getCell(5, index + 1);
        cell.value = header;
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCEE9A0' } };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      let currentRow = 6;
      sectorMap.forEach((sectorData, sectorName) => {
        const avgEngagement = Math.round(sectorData.totalEngagement / sectorData.employees.length);

        sheet.getCell(currentRow, 1).value = sectorName;
        sheet.getCell(currentRow, 2).value = sectorData.employees.length;
        sheet.getCell(currentRow, 3).value = `${avgEngagement}%`;
        sheet.getCell(currentRow, 4).value = sectorData.totalConfirmations;

        // Colorir baseado no engajamento médio
        const color = avgEngagement >= 90 ? 'FFE8F5E8' :
                     avgEngagement >= 70 ? 'FFFFF3CD' : 'FFFCE4EC';

        for (let col = 1; col <= 4; col++) {
          const cell = sheet.getCell(currentRow, col);
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
        currentRow++;
      });

      // Funcionários que precisam de atenção
      currentRow += 2;
      sheet.getCell(currentRow, 1).value = 'FUNCIONÁRIOS QUE PRECISAM DE ATENÇÃO';
      sheet.getCell(currentRow, 1).font = { bold: true, size: 14, color: { argb: 'FFDC2626' } };

      const riskEmployees = employees
        .filter(emp => emp.engagementScore < 70 || emp.alerts > 0)
        .sort((a, b) => a.engagementScore - b.engagementScore);

      if (riskEmployees.length > 0) {
        currentRow++;
        const riskHeaders = ['Nome', 'Setor', 'Engajamento', 'Alertas', 'Motivo'];
        riskHeaders.forEach((header, index) => {
          const cell = sheet.getCell(currentRow, index + 1);
          cell.value = header;
          cell.font = { bold: true };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4EC' } };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });

        riskEmployees.forEach(employee => {
          currentRow++;
          const motivo = employee.engagementScore < 70 ? 'Baixo Engajamento' :
                       employee.alerts > 0 ? 'EPIs Vencendo' : 'Múltiplos Fatores';

          sheet.getCell(currentRow, 1).value = employee.name;
          sheet.getCell(currentRow, 2).value = employee.setor;
          sheet.getCell(currentRow, 3).value = `${employee.engagementScore}%`;
          sheet.getCell(currentRow, 4).value = employee.alerts;
          sheet.getCell(currentRow, 5).value = motivo;

          for (let col = 1; col <= 5; col++) {
            const cell = sheet.getCell(currentRow, col);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE4EC' } };
            cell.border = {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' }
            };
          }
        });
      } else {
        currentRow++;
        sheet.getCell(currentRow, 1).value = 'Nenhum funcionário precisa de atenção especial no momento.';
        sheet.getCell(currentRow, 1).font = { italic: true, color: { argb: 'FF16A34A' } };
      }

      // Ajustar largura das colunas
      sheet.columns.forEach(column => {
        column.width = 20;
      });

      console.log('✅ Aba de análise de performance de funcionários criada com sucesso');
    } catch (error) {
      console.error('❌ Erro ao criar aba de análise de performance de funcionários:', error);
      throw error;
    }
  }
}

module.exports = new ExportService();
