const {
  PGR,
  Risk,
  PGRFunction,
  PGRRisk,
  PGREquipment,
  Company,
  Unit,
  Function,
  Sector,
  Equipment,
  Employee,
  PCMSO
} = require('../models');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs').promises;

class PGRController {
  // Gerar identificador único para PGR
  async generatePGRIdentifier(companyId) {
    try {
      const currentYear = new Date().getFullYear();
      const prefix = `PGR-${currentYear}`;

      // Buscar o último PGR da empresa no ano atual
      const lastPGR = await PGR.findOne({
        where: {
          companyId,
          identificador: {
            [require('sequelize').Op.like]: `${prefix}-%`
          }
        },
        order: [['identificador', 'DESC']]
      });

      let nextNumber = 1;

      if (lastPGR && lastPGR.identificador) {
        // Extrair o número do último identificador (ex: PGR-2025-003 → 003)
        const lastNumber = parseInt(lastPGR.identificador.split('-')[2]) || 0;
        nextNumber = lastNumber + 1;
      }

      // Formatar com zeros à esquerda (001, 002, 003...)
      const formattedNumber = nextNumber.toString().padStart(3, '0');
      const identifier = `${prefix}-${formattedNumber}`;

      // Identificador gerado com sucesso

      return identifier;
    } catch (error) {
      console.error('Erro ao gerar identificador PGR:', error);
      // Fallback: usar timestamp
      const timestamp = Date.now().toString().slice(-6);
      return `PGR-${new Date().getFullYear()}-${timestamp}`;
    }
  }

  // Calcular colaboradores expostos aos riscos do PGR
  async calculateExposedEmployees(pgrId, companyId) {
    try {
      // Buscar funções e setores vinculados ao PGR
      const pgrFunctions = await PGRFunction.findAll({
        where: { pgrId },
        include: [
          {
            model: Function,
            as: 'function',
            attributes: ['id', 'name']
          },
          {
            model: Sector,
            as: 'sector',
            attributes: ['id', 'name']
          }
        ]
      });

      if (!pgrFunctions || pgrFunctions.length === 0) {
        return 0;
      }

      // Extrair IDs únicos de funções e setores
      const functionIds = [...new Set(pgrFunctions.map(pf => pf.functionId).filter(Boolean))];
      const sectorIds = [...new Set(pgrFunctions.map(pf => pf.sectorId).filter(Boolean))];

      // Contar colaboradores únicos que atendem aos critérios
      const { Op } = require('sequelize');

      const whereConditions = {
        CompanyId: companyId,
        status: 'ativo' // Apenas colaboradores ativos
      };

      // Adicionar condições OR para funções e setores
      const orConditions = [];

      if (functionIds.length > 0) {
        orConditions.push({ functionId: { [Op.in]: functionIds } });
      }

      if (sectorIds.length > 0) {
        orConditions.push({ sectorId: { [Op.in]: sectorIds } });
      }

      if (orConditions.length > 0) {
        whereConditions[Op.or] = orConditions;
      }

      const exposedCount = await Employee.count({
        where: whereConditions,
        distinct: true // Evitar duplicatas
      });

      return exposedCount;
    } catch (error) {
      console.error('Erro ao calcular colaboradores expostos:', error);
      return 0;
    }
  }

  // Listar PGRs da unidade selecionada
  async index(req, res) {
    try {
      // 🔍 AUDITORIA LOG 7: Listagem de PGRs
      console.log('🔍 [AUDIT] Backend - Listando PGRs:', {
        userCompanyId: req.userCompany.id,
        userCompanyName: req.userCompany.name,
        queryParams: req.query,
        userEmail: req.user?.email,
        timestamp: new Date().toISOString()
      });

      // 🔧 AUDITORIA: Filtro inteligente por unitId ou companyId
      const { unitId, companyId } = req.query;

      console.log('🔍 [AUDIT BACKEND] Parâmetros recebidos:', {
        unitId,
        companyId,
        userCompanyId: req.userCompany.id,
        timestamp: new Date().toISOString()
      });

      // Validação de parâmetros
      if (unitId && typeof unitId !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'unitId deve ser uma string válida'
        });
      }

      if (companyId && typeof companyId !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'companyId deve ser uma string válida'
        });
      }

      // 🎯 LÓGICA DE FILTRO CONFORME DOCUMENTAÇÃO TÉCNICA:
      // 1. Se unitId fornecido → validar permissão e filtrar por unidade específica
      // 2. Se apenas companyId → filtrar por empresa (todos PGRs da empresa)
      // 3. Fallback → usar empresa do usuário
      let whereClause;
      let filtroTipo;

      if (unitId && unitId !== 'undefined' && unitId !== 'null') {
        // 🔒 VALIDAÇÃO DE SEGURANÇA: Verificar se a unidade pertence à empresa do usuário
        const unit = await Unit.findOne({
          where: {
            id: unitId,
            CompanyId: req.userCompany.id
          }
        });

        if (!unit) {
          console.log('🔍 [AUDIT BACKEND] ERRO DE SEGURANÇA - Unidade não pertence à empresa do usuário:', {
            unitId,
            userCompanyId: req.userCompany.id
          });
          return res.status(403).json({
            success: false,
            message: 'Você não tem permissão para acessar esta unidade'
          });
        }

        whereClause = { unitId };
        filtroTipo = 'unitId';
        console.log('🔍 [AUDIT BACKEND] Filtrando por UNIDADE (validada):', unitId);
      } else if (companyId && companyId !== 'undefined' && companyId !== 'null') {
        // 🔒 VALIDAÇÃO DE SEGURANÇA: Garantir que só acesse PGRs da própria empresa
        if (companyId !== req.userCompany.id) {
          console.log('🔍 [AUDIT BACKEND] ERRO DE SEGURANÇA - Tentativa de acessar empresa diferente:', {
            requestedCompanyId: companyId,
            userCompanyId: req.userCompany.id
          });
          return res.status(403).json({
            success: false,
            message: 'Você não tem permissão para acessar esta empresa'
          });
        }

        whereClause = { companyId };
        filtroTipo = 'companyId';
        console.log('🔍 [AUDIT BACKEND] Filtrando por EMPRESA (validada):', companyId);
      } else {
        // Fallback: usar empresa do usuário
        whereClause = { companyId: req.userCompany.id };
        filtroTipo = 'fallback-userCompany';
        console.log('🔍 [AUDIT BACKEND] FALLBACK - usando empresa do usuário:', req.userCompany.id);
      }

      console.log('🔍 [AUDIT BACKEND] Filtro final aplicado:', {
        whereClause,
        filtroTipo,
        timestamp: new Date().toISOString()
      });

      console.log('🔍 [AUDIT BACKEND] Executando query PGR.findAll...');
      const pgrs = await PGR.findAll({
        where: whereClause,
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name']
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj'],
            required: false // LEFT JOIN para permitir PGRs sem unidade
          },
          {
            model: PGRFunction,
            as: 'pgrFunctions',
            include: [
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name']
              },
              {
                model: Sector,
                as: 'sector',
                attributes: ['id', 'name']
              }
            ]
          },
          {
            model: PCMSO,
            as: 'pcmso',
            attributes: ['id', 'identificador', 'status', 'dataValidade'],
            required: false // LEFT JOIN para permitir PGRs sem PCMSO
          }
        ],
        order: [['createdAt', 'DESC']] // 🔥 CORREÇÃO CRONOLÓGICA: Ordenar por data/hora de criação
      });

      // Processar cada PGR individualmente para evitar problemas de contexto
      const pgrsWithCounts = [];

      for (const pgr of pgrs) {
        try {
          const pgrData = pgr.toJSON();
          pgrData.totalFuncoes = pgrData.pgrFunctions ? pgrData.pgrFunctions.length : 0;

          // Usar dados reais do banco
          pgrData.totalExpostos = pgr.totalExpostos || 0;

          pgrsWithCounts.push(pgrData);
        } catch (pgrError) {
          console.error('🚨 [PGR INDEX] Erro ao processar PGR', pgr.id, ':', pgrError);
          // Continuar com próximo PGR
        }
      }

      // Resultado processado com sucesso
      console.log('🔍 [AUDIT] Backend - PGRs encontrados:', {
        totalPGRs: pgrsWithCounts.length,
        filtro: whereClause,
        ordenacao: 'createdAt DESC (cronológica)',
        pgrIds: pgrsWithCounts.map(p => p.id),
        pgrIdentificadores: pgrsWithCounts.map(p => p.identificador),
        primeiroCreatedAt: pgrsWithCounts[0]?.createdAt,
        ultimoCreatedAt: pgrsWithCounts[pgrsWithCounts.length - 1]?.createdAt
      });

      res.json({
        success: true,
        data: pgrsWithCounts
      });
    } catch (error) {
      console.error('🚨 [AUDIT BACKEND] ERRO CRÍTICO ao listar PGRs:', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        sql: error.sql || 'N/A',
        original: error.original || 'N/A',
        whereClause,
        filtroTipo,
        timestamp: new Date().toISOString()
      });

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        debug: process.env.NODE_ENV === 'development' ? {
          error: error.message,
          sql: error.sql,
          filtro: whereClause
        } : undefined
      });
    }
  }

  // Buscar PGR por ID
  async show(req, res) {
    try {
      const { id } = req.params;

      // � AUDITORIA LOG 8: Busca de PGR por ID
      console.log('🔍 [AUDIT] Backend - Buscando PGR por ID:', {
        pgrId: id,
        userCompanyId: req.userCompany.id,
        userCompanyName: req.userCompany.name,
        userEmail: req.user?.email,
        timestamp: new Date().toISOString()
      });

      // Validar se o PGR pertence à empresa do usuário
      const pgr = await PGR.findOne({
        where: {
          id,
          companyId: req.userCompany.id
        },
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name', 'cnpj']
          },
          {
            model: PGRFunction,
            as: 'pgrFunctions',
            include: [
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name', 'description']
              },
              {
                model: Sector,
                as: 'sector',
                attributes: ['id', 'name']
              }
            ]
          },
          {
            model: PGRRisk,
            as: 'pgrRisks',
            include: [
              {
                model: Risk,
                as: 'risk',
                attributes: ['id', 'nome', 'tipo', 'descricao']
              },
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name']
              }
            ]
          },
          {
            model: PGREquipment,
            as: 'pgrEquipments',
            include: [
              {
                model: Equipment,
                as: 'equipment',
                attributes: ['id', 'ca', 'description']
              },
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name']
              }
            ]
          },
          {
            model: PCMSO,
            as: 'pcmso',
            required: false // LEFT JOIN para permitir PGRs sem PCMSO
          }
        ]
      });

      if (!pgr) {
        return res.status(404).json({
          success: false,
          message: 'PGR não encontrado ou você não tem permissão para acessá-lo'
        });
      }

      // 📦 QA LOG 5: PGR encontrado com relacionamentos
      console.log('📦 [QA] PGR encontrado:', {
        id: pgr.id,
        identificador: pgr.identificador,
        functionsCount: pgr.pgrFunctions?.length || 0,
        risksCount: pgr.pgrRisks?.length || 0,
        equipmentsCount: pgr.pgrEquipments?.length || 0
      });

      res.json({
        success: true,
        data: pgr
      });
    } catch (error) {
      console.error('Erro ao buscar PGR:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Criar novo PGR
  async store(req, res) {
    try {
      // Processar dados recebidos

      // Extrair dados básicos
      const {
        companyId,
        unitId, // 🔥 CORREÇÃO CRÍTICA: Extrair unitId
        dataElaboracao,
        dataValidade,
        responsavelTecnico,
        cargoResponsavel,
        observacoes,
        dataProximaRevisao,
        totalExpostos // 🔥 CORREÇÃO CRÍTICA: Receber total de expostos
      } = req.body;

      // 🔍 DEBUG LOG: Verificar dados recebidos
      console.log('🔍 [PGR STORE] Dados recebidos:', {
        companyId,
        unitId,
        responsavelTecnico,
        totalExpostos,
        hasUnitId: !!unitId
      });

      // Parse dos arrays que vêm como JSON strings do FormData
      let functions = [];
      let risks = [];
      let equipments = [];

      try {
        functions = req.body.functions ? JSON.parse(req.body.functions) : [];
        risks = req.body.risks ? JSON.parse(req.body.risks) : [];
        equipments = req.body.equipments ? JSON.parse(req.body.equipments) : [];
      } catch (parseError) {
        console.error('Erro ao fazer parse dos arrays:', parseError);
        functions = [];
        risks = [];
        equipments = [];
      }

      // 🔍 QA LOG 2: Arrays parseados
      console.log('🔍 [QA] Arrays parseados:', {
        functions: {
          raw: req.body.functions,
          parsed: functions,
          length: functions.length,
          type: typeof functions
        },
        risks: {
          raw: req.body.risks,
          parsed: risks,
          length: risks.length,
          type: typeof risks
        },
        equipments: {
          raw: req.body.equipments,
          parsed: equipments,
          length: equipments.length,
          type: typeof equipments
        }
      });

      // Dados extraídos e parseados com sucesso

      // Validações básicas
      if (!dataElaboracao || !dataValidade || !responsavelTecnico || !cargoResponsavel) {
        return res.status(400).json({
          success: false,
          message: 'Campos obrigatórios: dataElaboracao, dataValidade, responsavelTecnico, cargoResponsavel'
        });
      }

      // Usar empresa do usuário autenticado (segurança)
      const validatedCompanyId = req.userCompany.id;

      // O identificador vem do frontend
      const { identificador } = req.body;
      // Identificador validado

      // Criar o PGR
      const pgr = await PGR.create({
        identificador,
        companyId: validatedCompanyId,
        unitId: unitId || null, // 🔥 CORREÇÃO CRÍTICA: Incluir unitId
        dataElaboracao,
        dataValidade,
        responsavelTecnico,
        cargoResponsavel,
        observacoes,
        dataProximaRevisao,
        totalExpostos: parseInt(totalExpostos) || 0, // 🔥 CORREÇÃO CRÍTICA: Salvar total de expostos
        documentoPath: req.file ? req.file.path : null,
        documentoNome: req.file ? req.file.originalname : null
      });

      // 💾 QA LOG 3: PGR criado com sucesso
      console.log('💾 [QA] PGR criado com ID:', pgr.id);
      console.log('💾 [QA] Dados do PGR criado:', {
        id: pgr.id,
        identificador: pgr.identificador,
        companyId: pgr.companyId,
        totalExpostos: pgr.totalExpostos
      });

      // Adicionar funções se fornecidas
      if (functions && functions.length > 0) {
        const pgrFunctions = functions.map(func => ({
          pgrId: pgr.id,
          functionId: func.functionId,
          sectorId: func.sectorId,
          numeroColaboradores: func.numeroColaboradores || 0
        }));
        await PGRFunction.bulkCreate(pgrFunctions);
      } else {
      }

      // Adicionar riscos se fornecidos
      if (risks && risks.length > 0) {
        const pgrRisks = risks.map(risk => ({
          pgrId: pgr.id,
          riskId: risk.riskId,
          functionId: risk.functionId,
          nivelRisco: risk.nivelRisco,
          medidasControle: risk.medidasControle
        }));
        await PGRRisk.bulkCreate(pgrRisks);
      } else {
      }

      // Adicionar equipamentos se fornecidos
      if (equipments && equipments.length > 0) {
        const pgrEquipments = equipments.map(equip => ({
          pgrId: pgr.id,
          equipmentId: equip.equipmentId,
          functionId: equip.functionId,
          obrigatorio: equip.obrigatorio !== false,
          observacoes: equip.observacoes
        }));
        await PGREquipment.bulkCreate(pgrEquipments);
      } else {
      }

      // Buscar o PGR criado com todas as associações
      const createdPGR = await PGR.findByPk(pgr.id, {
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name']
          },
          {
            model: PGRFunction,
            as: 'pgrFunctions',
            include: [
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name']
              },
              {
                model: Sector,
                as: 'sector',
                attributes: ['id', 'name']
              }
            ]
          }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'PGR criado com sucesso',
        data: createdPGR
      });
    } catch (error) {
      console.error('Erro ao criar PGR:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Atualizar PGR completo
  async update(req, res) {
    try {
      const { id } = req.params;

      // Atualizando PGR

      // Buscar PGR e validar ownership
      const pgr = await PGR.findOne({
        where: {
          id,
          companyId: req.userCompany.id
        }
      });

      if (!pgr) {
        return res.status(404).json({
          success: false,
          message: 'PGR não encontrado ou você não tem permissão para editá-lo'
        });
      }

      // Extrair dados básicos
      const {
        dataElaboracao,
        dataValidade,
        responsavelTecnico,
        cargoResponsavel,
        observacoes,
        dataProximaRevisao
      } = req.body;

      // Parse dos arrays que vêm como JSON strings do FormData
      let functions = [];
      let risks = [];
      let equipments = [];

      try {
        functions = req.body.functions ? JSON.parse(req.body.functions) : [];
        risks = req.body.risks ? JSON.parse(req.body.risks) : [];
        equipments = req.body.equipments ? JSON.parse(req.body.equipments) : [];
      } catch (parseError) {
        console.error('🚨 [PGR UPDATE] Erro ao fazer parse dos arrays:', parseError);
        functions = [];
        risks = [];
        equipments = [];
      }

      // PGR já foi validado acima

      // Preparar dados para atualização
      const updateData = {
        companyId: req.userCompany.id, // Usar empresa validada
        dataElaboracao,
        dataValidade,
        responsavelTecnico,
        cargoResponsavel,
        observacoes,
        dataProximaRevisao
      };

      // Atualizar documento se fornecido
      if (req.file) {
        updateData.documentoPath = req.file.path;
        updateData.documentoNome = req.file.originalname;
      }

      await pgr.update(updateData);

      // Remover todas as associações antigas
      await PGRFunction.destroy({ where: { pgrId: id } });
      await PGRRisk.destroy({ where: { pgrId: id } });
      await PGREquipment.destroy({ where: { pgrId: id } });

      // Criar novas associações de funções
      if (functions && functions.length > 0) {
        const pgrFunctions = functions.map(func => ({
          pgrId: id,
          functionId: func.functionId,
          sectorId: func.sectorId,
          numeroColaboradores: func.numeroColaboradores || 0
        }));
        await PGRFunction.bulkCreate(pgrFunctions);
      }

      // Criar novas associações de riscos
      if (risks && risks.length > 0) {
        const pgrRisks = risks.map(risk => ({
          pgrId: id,
          riskId: risk.riskId,
          functionId: risk.functionId,
          nivelRisco: risk.nivelRisco,
          medidasControle: risk.medidasControle
        }));
        await PGRRisk.bulkCreate(pgrRisks);
      }

      // Criar novas associações de equipamentos
      if (equipments && equipments.length > 0) {
        const pgrEquipments = equipments.map(equipment => ({
          pgrId: id,
          equipmentId: equipment.equipmentId,
          functionId: equipment.functionId,
          obrigatorio: equipment.obrigatorio,
          observacoes: equipment.observacoes
        }));
        await PGREquipment.bulkCreate(pgrEquipments);
      }

      // PGR atualizado com sucesso

      res.json({
        success: true,
        message: 'PGR atualizado com sucesso'
      });
    } catch (error) {
      console.error('Erro ao atualizar PGR:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Excluir PGR
  async destroy(req, res) {
    try {
      const { id } = req.params;

      // Buscar PGR e validar ownership
      const pgr = await PGR.findOne({
        where: {
          id,
          companyId: req.userCompany.id
        }
      });

      if (!pgr) {
        return res.status(404).json({
          success: false,
          message: 'PGR não encontrado ou você não tem permissão para excluí-lo'
        });
      }

      // Remover arquivo se existir
      if (pgr.documentoPath) {
        try {
          await fs.unlink(pgr.documentoPath);
        } catch (error) {
          console.warn('Erro ao remover arquivo:', error.message);
        }
      }

      await pgr.destroy();

      res.json({
        success: true,
        message: 'PGR excluído com sucesso'
      });
    } catch (error) {
      console.error('Erro ao excluir PGR:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Download do documento
  async download(req, res) {
    try {
      const { id } = req.params;

      // Buscar PGR e validar ownership
      const pgr = await PGR.findOne({
        where: {
          id,
          companyId: req.userCompany.id
        }
      });

      if (!pgr || !pgr.documentoPath) {
        return res.status(404).json({
          success: false,
          message: 'Documento não encontrado ou você não tem permissão para acessá-lo'
        });
      }

      const filePath = path.resolve(pgr.documentoPath);

      // Verificar se o arquivo existe
      try {
        await fs.access(filePath);
      } catch (error) {
        return res.status(404).json({
          success: false,
          message: 'Arquivo não encontrado no servidor'
        });
      }

      res.download(filePath, pgr.documentoNome || 'documento-pgr.pdf');
    } catch (error) {
      console.error('Erro ao fazer download:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Visualizar documento (preview)
  async viewDocument(req, res) {
    try {
      const { id } = req.params;

      // Buscar PGR e validar ownership
      const pgr = await PGR.findOne({
        where: {
          id,
          companyId: req.userCompany.id
        }
      });

      if (!pgr || !pgr.documentoPath) {
        return res.status(404).json({
          success: false,
          message: 'Documento não encontrado ou você não tem permissão para acessá-lo'
        });
      }

      const filePath = path.resolve(pgr.documentoPath);

      // Verificar se o arquivo existe
      try {
        await fs.access(filePath);
      } catch (error) {
        return res.status(404).json({
          success: false,
          message: 'Arquivo não encontrado no servidor'
        });
      }

      // Definir content-type baseado na extensão
      const ext = path.extname(filePath).toLowerCase();
      let contentType = 'application/octet-stream';

      if (ext === '.pdf') {
        contentType = 'application/pdf';
      } else if (ext === '.doc' || ext === '.docx') {
        contentType = 'application/msword';
      }

      // Enviar arquivo para visualização inline
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', 'inline; filename="' + (pgr.documentoNome || 'documento-pgr.pdf') + '"');

      const fileStream = require('fs').createReadStream(filePath);
      fileStream.pipe(res);
    } catch (error) {
      console.error('Erro ao visualizar documento:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Método estático para calcular colaboradores expostos (sem dependência de contexto)
  async calculateExposedEmployeesStatic(pgrId, companyId) {
    try {
      // Calculando colaboradores expostos

      // Buscar funções e setores vinculados ao PGR
      const pgrFunctions = await PGRFunction.findAll({
        where: { pgrId },
        include: [
          {
            model: Function,
            as: 'function',
            attributes: ['id', 'name']
          },
          {
            model: Sector,
            as: 'sector',
            attributes: ['id', 'name']
          }
        ]
      });

      if (!pgrFunctions || pgrFunctions.length === 0) {
        return 0;
      }

      // Extrair IDs únicos de funções e setores
      const functionIds = [...new Set(pgrFunctions.map(pf => pf.functionId).filter(Boolean))];
      const sectorIds = [...new Set(pgrFunctions.map(pf => pf.sectorId).filter(Boolean))];

      // Contar colaboradores únicos que atendem aos critérios
      const whereConditions = {
        CompanyId: companyId,
        status: 'ativo' // Apenas colaboradores ativos
      };

      // Adicionar condições OR para funções e setores
      const orConditions = [];

      if (functionIds.length > 0) {
        orConditions.push({ functionId: { [require('sequelize').Op.in]: functionIds } });
      }

      if (sectorIds.length > 0) {
        orConditions.push({ sectorId: { [require('sequelize').Op.in]: sectorIds } });
      }

      if (orConditions.length > 0) {
        whereConditions[require('sequelize').Op.or] = orConditions;
      }

      const exposedCount = await Employee.count({
        where: whereConditions,
        distinct: true // Evitar duplicatas
      });
      return exposedCount;
    } catch (error) {
      console.error('Erro ao calcular colaboradores expostos:', error);
      return 0;
    }
  }

  // Gerar identificador único para novo PGR
  async generateIdentifier(req, res) {
    try {
      console.log('🔍 [DEBUG] generateIdentifier - req.user:', req.user?.id);
      console.log('🔍 [DEBUG] generateIdentifier - req.userCompany:', req.userCompany?.id);

      if (!req.userCompany || !req.userCompany.id) {
        console.error('❌ [ERROR] userCompany não encontrada no request');
        return res.status(400).json({
          success: false,
          message: 'Empresa do usuário não encontrada'
        });
      }

      const companyId = req.userCompany.id;

      // Gerar identificador único
      const currentYear = new Date().getFullYear();
      const randomNumber = Math.floor(Math.random() * 900000) + 100000; // 6 dígitos
      const identifier = `PGR-${currentYear}-${randomNumber}`;

      console.log('✅ [SUCCESS] Identificador gerado:', identifier);

      res.json({
        success: true,
        data: { identifier }
      });
    } catch (error) {
      console.error('❌ [ERROR] Erro ao gerar identificador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        debug: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // 🆕 Listar PGRs por unidade
  async getPGRsByUnit(req, res) {
    try {
      const { unitId } = req.params;

      console.log('🔍 [PGR UNIT] Buscando PGRs por unidade:', {
        unitId,
        userType: req.user?.type,
        userCompanyId: req.userCompany?.id
      });

      // Verificar se a unidade pertence à empresa do usuário
      const unit = await Unit.findOne({
        where: {
          id: unitId,
          CompanyId: req.userCompany.id
        }
      });

      if (!unit) {
        return res.status(404).json({
          success: false,
          message: 'Unit not found or not authorized'
        });
      }

      // Buscar PGRs da unidade
      const pgrs = await PGR.findAll({
        where: {
          unitId: unitId,
          companyId: req.userCompany.id
        },
        include: [
          {
            model: Company,
            as: 'company',
            attributes: ['id', 'name']
          },
          {
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'cnpj']
          },
          {
            model: PGRFunction,
            as: 'pgrFunctions',
            include: [
              {
                model: Function,
                as: 'function',
                attributes: ['id', 'name']
              },
              {
                model: Sector,
                as: 'sector',
                attributes: ['id', 'name']
              }
            ]
          },
          {
            model: PCMSO,
            as: 'pcmso',
            attributes: ['id', 'identificador', 'status', 'dataValidade'],
            required: false // LEFT JOIN para permitir PGRs sem PCMSO
          }
        ],
        order: [['createdAt', 'DESC']] // 🔥 CORREÇÃO CRONOLÓGICA: Ordenar por data/hora de criação
      });

      console.log('✅ [PGR UNIT] PGRs encontrados:', {
        count: pgrs.length,
        unitId,
        ordenacao: 'createdAt DESC (cronológica)',
        primeiroCreatedAt: pgrs[0]?.createdAt,
        ultimoCreatedAt: pgrs[pgrs.length - 1]?.createdAt
      });

      return res.status(200).json({
        success: true,
        count: pgrs.length,
        data: pgrs,
        unit: {
          id: unit.id,
          name: unit.name,
          cnpj: unit.cnpj
        }
      });

    } catch (error) {
      console.error('🚨 [PGR UNIT] Erro ao buscar PGRs por unidade:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

module.exports = new PGRController();
