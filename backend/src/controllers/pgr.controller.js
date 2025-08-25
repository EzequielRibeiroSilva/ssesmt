const {
  PGR,
  Risk,
  PGRFunction,
  PGRRisk,
  PGREquipment,
  Company,
  Function,
  Sector,
  Equipment,
  Employee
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

      console.log(`🆔 [PGR ID] Gerado identificador: ${identifier} para empresa ${companyId}`);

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

  // Listar PGRs da empresa
  async index(req, res) {
    try {
      console.log('🔍 [PGR INDEX] === INICIANDO LISTAGEM DE PGRs ===');

      // A empresa já foi validada pelo middleware validateCompanyAccess
      const companyId = req.userCompany.id;
      console.log('🔍 [PGR INDEX] companyId validado:', companyId);

      console.log('🔍 [PGR INDEX] Buscando PGRs no banco...');
      const pgrs = await PGR.findAll({
        where: { companyId },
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
        ],
        order: [['dataElaboracao', 'DESC']]
      });

      console.log('🔍 [PGR INDEX] PGRs encontrados:', pgrs.length);

      // Processar cada PGR individualmente para evitar problemas de contexto
      const pgrsWithCounts = [];

      for (const pgr of pgrs) {
        try {
          console.log('🔍 [PGR INDEX] Processando PGR ID:', pgr.id);

          const pgrData = pgr.toJSON();
          pgrData.totalFuncoes = pgrData.pgrFunctions ? pgrData.pgrFunctions.length : 0;

          // 🔥 CORREÇÃO DEFINITIVA: Usar dados reais do banco
          pgrData.totalExpostos = pgr.totalExpostos || 0;
          console.log('✅ [PGR INDEX] Total expostos do banco:', pgrData.totalExpostos);

          pgrsWithCounts.push(pgrData);
        } catch (pgrError) {
          console.error('🚨 [PGR INDEX] Erro ao processar PGR', pgr.id, ':', pgrError);
          // Continuar com próximo PGR
        }
      }

      console.log('🔍 [PGR INDEX] === RESULTADO FINAL ===');
      console.log('🔍 [PGR INDEX] Total PGRs processados:', pgrsWithCounts.length);

      res.json({
        success: true,
        data: pgrsWithCounts
      });
    } catch (error) {
      console.error('🚨 [PGR INDEX] Erro ao listar PGRs:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Buscar PGR por ID
  async show(req, res) {
    try {
      const { id } = req.params;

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
          }
        ]
      });

      if (!pgr) {
        return res.status(404).json({
          success: false,
          message: 'PGR não encontrado ou você não tem permissão para acessá-lo'
        });
      }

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
      console.log('🔍 [PGR DEBUG] === DADOS RECEBIDOS ===');
      console.log('🔍 [PGR DEBUG] req.body:', JSON.stringify(req.body, null, 2));
      console.log('🔍 [PGR DEBUG] req.file:', req.file ? req.file.originalname : 'Nenhum arquivo');

      // Extrair dados básicos
      const {
        companyId,
        dataElaboracao,
        dataValidade,
        responsavelTecnico,
        cargoResponsavel,
        observacoes,
        dataProximaRevisao,
        totalExpostos // 🔥 CORREÇÃO CRÍTICA: Receber total de expostos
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
        console.error('🚨 [PGR DEBUG] Erro ao fazer parse dos arrays:', parseError);
        functions = [];
        risks = [];
        equipments = [];
      }

      console.log('🔍 [PGR DEBUG] === DADOS EXTRAÍDOS E PARSEADOS ===');
      console.log('🔍 [PGR DEBUG] functions:', functions);
      console.log('🔍 [PGR DEBUG] risks:', risks);
      console.log('🔍 [PGR DEBUG] equipments:', equipments);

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
      console.log('🆔 [PGR DEBUG] Identificador recebido:', identificador);

      // Criar o PGR
      const pgr = await PGR.create({
        identificador,
        companyId: validatedCompanyId,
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

      // Adicionar funções se fornecidas
      if (functions && functions.length > 0) {
        const pgrFunctions = functions.map(func => ({
          pgrId: pgr.id,
          functionId: func.functionId,
          sectorId: func.sectorId,
          numeroColaboradores: func.numeroColaboradores || 0
        }));
        await PGRFunction.bulkCreate(pgrFunctions);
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

      console.log('🔄 [PGR UPDATE] === ATUALIZANDO PGR ===');
      console.log('🔄 [PGR UPDATE] ID:', id);
      console.log('🔄 [PGR UPDATE] req.body:', JSON.stringify(req.body, null, 2));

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

      console.log('✅ [PGR UPDATE] PGR atualizado com sucesso');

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
      console.log('🔍 [CALC STATIC] Calculando expostos para PGR:', pgrId, 'Empresa:', companyId);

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

      console.log('🔍 [CALC STATIC] PGRFunctions encontradas:', pgrFunctions.length);

      if (!pgrFunctions || pgrFunctions.length === 0) {
        console.log('🔍 [CALC STATIC] Nenhuma função encontrada para o PGR');
        return 0;
      }

      // Extrair IDs únicos de funções e setores
      const functionIds = [...new Set(pgrFunctions.map(pf => pf.functionId).filter(Boolean))];
      const sectorIds = [...new Set(pgrFunctions.map(pf => pf.sectorId).filter(Boolean))];

      console.log('🔍 [CALC STATIC] functionIds:', functionIds);
      console.log('🔍 [CALC STATIC] sectorIds:', sectorIds);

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

      console.log('🔍 [CALC STATIC] whereConditions:', JSON.stringify(whereConditions, null, 2));

      const exposedCount = await Employee.count({
        where: whereConditions,
        distinct: true // Evitar duplicatas
      });

      console.log('🔍 [CALC STATIC] exposedCount final:', exposedCount);
      return exposedCount;
    } catch (error) {
      console.error('🚨 [CALC STATIC] Erro ao calcular colaboradores expostos:', error);
      return 0;
    }
  }
}

module.exports = new PGRController();
