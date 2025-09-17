const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');

// Models
const { 
  Company, 
  Unit, 
  Employee, 
  EquipmentDelivery, 
  Equipment, 
  Alert,
  TrainingAlert,
  DigitalConfirmation,
  AuxiliarUnitAccess
} = require('../models');

/**
 * Gerar relatório de conformidade em PDF
 */
exports.generateComplianceReport = async (req, res, next) => {
  try {
    const { unitId, format = 'pdf' } = req.query;
    const userId = req.user.id;
    const userType = req.user.type;

    console.log('📄 Gerando relatório de conformidade...', { unitId, format, userType });

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: userId },
      include: [{ model: Unit, as: 'units' }]
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada'
      });
    }

    // Verificar permissões e definir unidades permitidas
    let allowedUnitIds = [];
    
    if (userType === 'master') {
      // Master tem acesso a todas as unidades da empresa
      allowedUnitIds = company.units.map(unit => unit.id);
    } else if (userType === 'common') {
      // Common tem acesso a todas as unidades da empresa
      allowedUnitIds = company.units.map(unit => unit.id);
    } else if (userType === 'auxiliar') {
      // Auxiliar tem acesso apenas às unidades específicas
      const auxiliarAccess = await AuxiliarUnitAccess.findAll({
        where: { UserId: userId },
        attributes: ['UnitId']
      });
      allowedUnitIds = auxiliarAccess.map(access => access.UnitId);
    }

    // Filtrar por unidade específica se fornecida
    if (unitId) {
      if (!allowedUnitIds.includes(unitId)) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado a esta unidade'
        });
      }
      allowedUnitIds = [unitId];
    }

    // Construir filtro de colaboradores
    const employeeWhere = { 
      CompanyId: company.id,
      UnitId: { [Op.in]: allowedUnitIds }
    };

    // Buscar dados para o relatório
    const today = new Date();
    const employees = await Employee.findAll({
      where: employeeWhere,
      attributes: ['id', 'name', 'matricula', 'setor', 'funcao', 'status', 'admissao'],
      include: [
        {
          model: Unit,
          as: 'unit',
          attributes: ['id', 'name']
        },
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

    // Processar dados de conformidade
    const complianceData = employees.map(employee => {
      const activeDeliveries = employee.EquipmentDeliveries?.filter(d => d.deliveryType === 'entrega') || [];
      const expiringDeliveries = activeDeliveries.filter(d => {
        if (!d.nextReplacement) return false;
        const daysUntilExpiration = Math.ceil((new Date(d.nextReplacement) - today) / (1000 * 60 * 60 * 24));
        return daysUntilExpiration <= 30 && daysUntilExpiration >= 0;
      });

      const expiredDeliveries = activeDeliveries.filter(d => {
        if (!d.nextReplacement) return false;
        return new Date(d.nextReplacement) < today;
      });

      const confirmations = employee.DigitalConfirmations || [];
      const confirmationRate = confirmations.length > 0
        ? Math.round((confirmations.filter(c => c.status === 'confirmed').length / confirmations.length) * 100)
        : 0;

      // Determinar status de conformidade
      let status = 'Conforme';
      let priority = 0;
      
      if (expiredDeliveries.length > 0) {
        status = 'Crítico';
        priority = 3;
      } else if (expiringDeliveries.length > 0) {
        status = 'Atenção';
        priority = 2;
      } else if (confirmationRate < 80) {
        status = 'Atenção';
        priority = 1;
      }

      return {
        employee: {
          name: employee.name,
          matricula: employee.matricula,
          setor: employee.setor,
          funcao: employee.funcao,
          unit: employee.Unit?.name || 'N/A'
        },
        compliance: {
          activeEpis: activeDeliveries.length,
          expiringEpis: expiringDeliveries.length,
          expiredEpis: expiredDeliveries.length,
          confirmationRate,
          status,
          priority
        }
      };
    });

    // Ordenar por prioridade (críticos primeiro)
    complianceData.sort((a, b) => b.compliance.priority - a.compliance.priority);

    // Estatísticas gerais
    const totalEmployees = complianceData.length;
    const compliantEmployees = complianceData.filter(emp => emp.compliance.status === 'Conforme').length;
    const attentionEmployees = complianceData.filter(emp => emp.compliance.status === 'Atenção').length;
    const criticalEmployees = complianceData.filter(emp => emp.compliance.status === 'Crítico').length;
    const overallComplianceRate = totalEmployees > 0 ? Math.round((compliantEmployees / totalEmployees) * 100) : 0;

    // Gerar PDF
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true
    });

    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));

    // Configurações de layout
    const margin = 50;
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - (margin * 2);

    // CABEÇALHO
    doc.fontSize(22).font('Helvetica-Bold').text('RELATÓRIO DE CONFORMIDADE', margin, margin, { align: 'center' });
    doc.fontSize(14).font('Helvetica').text('Sistema de Segurança e Saúde no Trabalho', { align: 'center' });
    doc.moveDown(2);

    // Informações da empresa
    doc.fontSize(12).font('Helvetica-Bold').text(`Empresa: ${company.name}`, margin);
    if (unitId) {
      const unit = company.units.find(u => u.id === unitId);
      doc.fontSize(11).font('Helvetica').text(`Unidade: ${unit?.name || 'N/A'}`);
    } else {
      doc.fontSize(11).font('Helvetica').text('Unidades: Todas as unidades da empresa');
    }
    doc.text(`Data de Geração: ${today.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })}`);
    doc.moveDown(2);

    // LINHA SEPARADORA
    doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
    doc.moveDown();

    // RESUMO EXECUTIVO
    doc.fontSize(18).font('Helvetica-Bold').text('RESUMO EXECUTIVO', margin);
    doc.moveDown();

    // Informações principais em texto direto
    doc.fontSize(12).font('Helvetica');

    if (totalEmployees === 0) {
      doc.text('• Nenhum colaborador cadastrado no sistema', margin + 20);
      doc.text('• Não há dados de conformidade para análise', margin + 20);
      doc.text('• Recomenda-se cadastrar colaboradores para gerar relatórios completos', margin + 20);
    } else {
      doc.text(`• Total de colaboradores analisados: ${totalEmployees}`, margin + 20);
      doc.text(`• Taxa de conformidade geral: ${overallComplianceRate}%`, margin + 20);
      doc.text(`• Colaboradores em conformidade: ${compliantEmployees}`, margin + 20);
      doc.text(`• Colaboradores que requerem atenção: ${attentionEmployees}`, margin + 20);
      doc.text(`• Colaboradores em situação crítica: ${criticalEmployees}`, margin + 20);
    }

    doc.moveDown(2);

    // ANÁLISE DE CONFORMIDADE POR CATEGORIA
    doc.fontSize(16).font('Helvetica-Bold').text('ANÁLISE POR CATEGORIA', margin);
    doc.moveDown();

    // EPIs
    const totalActiveEpis = complianceData.reduce((sum, emp) => sum + emp.compliance.activeEpis, 0);
    const totalExpiringEpis = complianceData.reduce((sum, emp) => sum + emp.compliance.expiringEpis, 0);
    const totalExpiredEpis = complianceData.reduce((sum, emp) => sum + emp.compliance.expiredEpis, 0);

    doc.fontSize(14).font('Helvetica-Bold').text('EQUIPAMENTOS DE PROTEÇÃO INDIVIDUAL (EPIs)', margin);
    doc.fontSize(11).font('Helvetica');
    doc.text(`• EPIs ativos no sistema: ${totalActiveEpis}`, margin + 20);
    doc.text(`• EPIs com vencimento próximo (30 dias): ${totalExpiringEpis}`, margin + 20);
    doc.text(`• EPIs vencidos: ${totalExpiredEpis}`, margin + 20);

    if (totalExpiredEpis > 0) {
      doc.fillColor('red').text(`⚠ ATENÇÃO: ${totalExpiredEpis} EPIs vencidos requerem substituição imediata`, margin + 20);
      doc.fillColor('black');
    }

    if (totalExpiringEpis > 0) {
      doc.fillColor('orange').text(`⚠ ALERTA: ${totalExpiringEpis} EPIs vencendo em breve - programar substituição`, margin + 20);
      doc.fillColor('black');
    }

    doc.moveDown();

    // CONFIRMAÇÕES DIGITAIS
    const totalConfirmations = complianceData.reduce((sum, emp) => sum + (emp.compliance.confirmationRate || 0), 0);
    const avgConfirmationRate = totalEmployees > 0 ? Math.round(totalConfirmations / totalEmployees) : 0;

    doc.fontSize(14).font('Helvetica-Bold').text('CONFIRMAÇÕES DIGITAIS', margin);
    doc.fontSize(11).font('Helvetica');
    doc.text(`• Taxa média de confirmação: ${avgConfirmationRate}%`, margin + 20);

    if (avgConfirmationRate < 80) {
      doc.fillColor('red').text('⚠ Taxa de confirmação abaixo do recomendado (80%)', margin + 20);
      doc.fillColor('black');
    } else if (avgConfirmationRate < 90) {
      doc.fillColor('orange').text('⚠ Taxa de confirmação pode ser melhorada', margin + 20);
      doc.fillColor('black');
    } else {
      doc.fillColor('green').text('✓ Taxa de confirmação satisfatória', margin + 20);
      doc.fillColor('black');
    }

    doc.moveDown(2);

    // RECOMENDAÇÕES
    doc.fontSize(16).font('Helvetica-Bold').text('RECOMENDAÇÕES', margin);
    doc.moveDown();

    doc.fontSize(11).font('Helvetica');

    if (totalEmployees === 0) {
      doc.text('1. Cadastrar colaboradores no sistema para iniciar o controle de conformidade', margin + 20);
      doc.text('2. Definir funções e setores para organização adequada', margin + 20);
      doc.text('3. Cadastrar EPIs necessários para cada função', margin + 20);
      doc.text('4. Implementar processo de entrega e controle de EPIs', margin + 20);
    } else {
      if (criticalEmployees > 0) {
        doc.fillColor('red').text(`1. URGENTE: Atender ${criticalEmployees} colaboradores em situação crítica`, margin + 20);
        doc.fillColor('black');
      }

      if (totalExpiredEpis > 0) {
        doc.text(`2. Substituir imediatamente ${totalExpiredEpis} EPIs vencidos`, margin + 20);
      }

      if (totalExpiringEpis > 0) {
        doc.text(`3. Programar substituição de ${totalExpiringEpis} EPIs com vencimento próximo`, margin + 20);
      }

      if (avgConfirmationRate < 80) {
        doc.text('4. Melhorar processo de confirmação digital de entregas', margin + 20);
        doc.text('5. Treinar colaboradores sobre importância das confirmações', margin + 20);
      }

      doc.text('6. Manter monitoramento contínuo da conformidade', margin + 20);
      doc.text('7. Realizar auditorias periódicas do sistema', margin + 20);
    }

    doc.moveDown(2);

    // CONCLUSÃO
    doc.fontSize(16).font('Helvetica-Bold').text('CONCLUSÃO', margin);
    doc.moveDown();

    doc.fontSize(11).font('Helvetica');

    if (totalEmployees === 0) {
      doc.text('O sistema está configurado mas ainda não possui dados operacionais. ', margin + 20, doc.y, { continued: true });
      doc.text('É necessário cadastrar colaboradores e iniciar o processo de controle de EPIs para ', { continued: true });
      doc.text('gerar relatórios de conformidade completos e efetivos.');
    } else if (overallComplianceRate >= 90) {
      doc.fillColor('green').text(`A empresa apresenta excelente nível de conformidade (${overallComplianceRate}%). `, margin + 20, doc.y, { continued: true });
      doc.fillColor('black').text('Manter os processos atuais e monitoramento contínuo.');
    } else if (overallComplianceRate >= 70) {
      doc.fillColor('orange').text(`A empresa apresenta nível satisfatório de conformidade (${overallComplianceRate}%). `, margin + 20, doc.y, { continued: true });
      doc.fillColor('black').text('Implementar melhorias pontuais conforme recomendações acima.');
    } else {
      doc.fillColor('red').text(`A empresa apresenta nível crítico de conformidade (${overallComplianceRate}%). `, margin + 20, doc.y, { continued: true });
      doc.fillColor('black').text('Ação imediata necessária para adequação às normas de segurança.');
    }

    // RODAPÉ
    doc.fontSize(8).font('Helvetica').fillColor('gray').text(
      `Relatório gerado automaticamente pelo Sistema SSESMT em ${today.toLocaleString('pt-BR')} | Página 1`,
      margin,
      doc.page.height - 30,
      { align: 'center' }
    );

    doc.end();

    // Aguardar conclusão do PDF
    const pdfBuffer = await new Promise((resolve, reject) => {
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        console.log('✅ Relatório de conformidade gerado com sucesso');
        resolve(buffer);
      });
      doc.on('error', reject);
    });

    // Configurar headers para download
    const fileName = `relatorio-conformidade-${today.toISOString().split('T')[0]}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    // Enviar PDF
    res.send(pdfBuffer);

  } catch (error) {
    console.error('❌ Erro ao gerar relatório de conformidade:', error);
    next(error);
  }
};

/**
 * Exportar lista de vencimentos em Excel
 */
exports.exportExpirationsList = async (req, res, next) => {
  try {
    const { unitId, format = 'xlsx' } = req.query;
    const userId = req.user.id;
    const userType = req.user.type;

    console.log('📊 Exportando lista de vencimentos...', { unitId, format, userType });

    // Encontrar a empresa do usuário
    const company = await Company.findOne({
      where: { UserId: userId },
      include: [{ model: Unit, as: 'units' }]
    });

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Empresa não encontrada'
      });
    }

    // Verificar permissões e definir unidades permitidas
    let allowedUnitIds = [];
    
    if (userType === 'master') {
      allowedUnitIds = company.units.map(unit => unit.id);
    } else if (userType === 'common') {
      allowedUnitIds = company.units.map(unit => unit.id);
    } else if (userType === 'auxiliar') {
      const auxiliarAccess = await AuxiliarUnitAccess.findAll({
        where: { UserId: userId },
        attributes: ['UnitId']
      });
      allowedUnitIds = auxiliarAccess.map(access => access.UnitId);
    }

    // Filtrar por unidade específica se fornecida
    if (unitId) {
      if (!allowedUnitIds.includes(unitId)) {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado a esta unidade'
        });
      }
      allowedUnitIds = [unitId];
    }

    // Buscar vencimentos próximos (próximos 60 dias)
    const today = new Date();
    const futureDate = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);

    const expiringDeliveries = await EquipmentDelivery.findAll({
      where: {
        deliveryType: 'entrega',
        nextReplacement: {
          [Op.between]: [today, futureDate]
        }
      },
      include: [
        {
          model: Employee,
          where: {
            CompanyId: company.id,
            UnitId: { [Op.in]: allowedUnitIds }
          },
          include: [
            {
              model: Unit,
              as: 'unit',
              attributes: ['name']
            }
          ]
        },
        {
          model: Equipment,
          attributes: ['description', 'ca', 'protectionType']
        }
      ],
      order: [['nextReplacement', 'ASC']]
    });

    // Criar workbook Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Vencimentos');

    // Configurar cabeçalhos
    worksheet.columns = [
      { header: 'Matrícula', key: 'matricula', width: 15 },
      { header: 'Nome', key: 'name', width: 30 },
      { header: 'Unidade', key: 'unit', width: 20 },
      { header: 'Setor', key: 'setor', width: 20 },
      { header: 'Função', key: 'funcao', width: 25 },
      { header: 'EPI', key: 'equipment', width: 30 },
      { header: 'CA', key: 'ca', width: 15 },
      { header: 'Data Entrega', key: 'deliveryDate', width: 15 },
      { header: 'Data Vencimento', key: 'expirationDate', width: 15 },
      { header: 'Dias Restantes', key: 'daysRemaining', width: 15 },
      { header: 'Status', key: 'status', width: 15 }
    ];

    // Estilizar cabeçalho
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Adicionar dados
    expiringDeliveries.forEach(delivery => {
      const daysRemaining = Math.ceil((new Date(delivery.nextReplacement) - today) / (1000 * 60 * 60 * 24));
      const status = daysRemaining <= 0 ? 'Vencido' : 
                    daysRemaining <= 7 ? 'Crítico' : 
                    daysRemaining <= 30 ? 'Atenção' : 'Normal';

      worksheet.addRow({
        matricula: delivery.Employee.matricula,
        name: delivery.Employee.name,
        unit: delivery.Employee.Unit?.name || 'N/A',
        setor: delivery.Employee.setor,
        funcao: delivery.Employee.funcao,
        equipment: delivery.Equipment?.description || 'N/A',
        ca: delivery.Equipment?.ca || 'N/A',
        deliveryDate: delivery.deliveryDate ? new Date(delivery.deliveryDate).toLocaleDateString('pt-BR') : 'N/A',
        expirationDate: new Date(delivery.nextReplacement).toLocaleDateString('pt-BR'),
        daysRemaining: daysRemaining,
        status: status
      });
    });

    // Gerar buffer Excel
    const buffer = await workbook.xlsx.writeBuffer();

    // Configurar headers para download
    const fileName = `lista-vencimentos-${today.toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'no-cache');

    console.log('✅ Lista de vencimentos exportada com sucesso');
    res.send(buffer);

  } catch (error) {
    console.error('❌ Erro ao exportar lista de vencimentos:', error);
    next(error);
  }
};
