const { Risk } = require('../models');
const { Op } = require('sequelize');

class RiskController {
  // Listar todos os riscos ativos
  async index(req, res) {
    try {
      const { tipo, search } = req.query;
      
      const whereClause = { ativo: true };
      
      // Filtrar por tipo se fornecido
      if (tipo) {
        whereClause.tipo = tipo;
      }
      
      // Buscar por nome se fornecido
      if (search) {
        whereClause.nome = {
          [Op.iLike]: `%${search}%`
        };
      }

      const risks = await Risk.findAll({
        where: whereClause,
        order: [['tipo', 'ASC'], ['nome', 'ASC']]
      });

      res.json({
        success: true,
        data: risks
      });
    } catch (error) {
      console.error('Erro ao listar riscos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Listar riscos agrupados por tipo
  async groupedByType(req, res) {
    try {
      const risks = await Risk.findAll({
        where: { ativo: true },
        order: [['tipo', 'ASC'], ['nome', 'ASC']]
      });

      // Agrupar por tipo
      const groupedRisks = risks.reduce((acc, risk) => {
        const tipo = risk.tipo;
        if (!acc[tipo]) {
          acc[tipo] = [];
        }
        acc[tipo].push(risk);
        return acc;
      }, {});

      res.json({
        success: true,
        data: groupedRisks
      });
    } catch (error) {
      console.error('Erro ao listar riscos agrupados:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Buscar risco por ID
  async show(req, res) {
    try {
      const { id } = req.params;

      const risk = await Risk.findByPk(id);
      if (!risk) {
        return res.status(404).json({
          success: false,
          message: 'Risco não encontrado'
        });
      }

      res.json({
        success: true,
        data: risk
      });
    } catch (error) {
      console.error('Erro ao buscar risco:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Criar novo risco
  async store(req, res) {
    try {
      const { nome, tipo, descricao } = req.body;

      if (!nome || !tipo) {
        return res.status(400).json({
          success: false,
          message: 'Nome e tipo são obrigatórios'
        });
      }

      // Verificar se já existe um risco com o mesmo nome
      const existingRisk = await Risk.findOne({
        where: {
          nome: {
            [Op.iLike]: nome
          }
        }
      });

      if (existingRisk) {
        return res.status(400).json({
          success: false,
          message: 'Já existe um risco com este nome'
        });
      }

      const risk = await Risk.create({
        nome,
        tipo,
        descricao,
        ativo: true
      });

      res.status(201).json({
        success: true,
        message: 'Risco criado com sucesso',
        data: risk
      });
    } catch (error) {
      console.error('Erro ao criar risco:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Atualizar risco
  async update(req, res) {
    try {
      const { id } = req.params;
      const { nome, tipo, descricao, ativo } = req.body;

      const risk = await Risk.findByPk(id);
      if (!risk) {
        return res.status(404).json({
          success: false,
          message: 'Risco não encontrado'
        });
      }

      // Verificar se já existe outro risco com o mesmo nome
      if (nome && nome !== risk.nome) {
        const existingRisk = await Risk.findOne({
          where: {
            nome: {
              [Op.iLike]: nome
            },
            id: {
              [Op.ne]: id
            }
          }
        });

        if (existingRisk) {
          return res.status(400).json({
            success: false,
            message: 'Já existe um risco com este nome'
          });
        }
      }

      await risk.update({
        nome: nome || risk.nome,
        tipo: tipo || risk.tipo,
        descricao: descricao !== undefined ? descricao : risk.descricao,
        ativo: ativo !== undefined ? ativo : risk.ativo
      });

      res.json({
        success: true,
        message: 'Risco atualizado com sucesso',
        data: risk
      });
    } catch (error) {
      console.error('Erro ao atualizar risco:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Desativar risco (soft delete)
  async destroy(req, res) {
    try {
      const { id } = req.params;

      const risk = await Risk.findByPk(id);
      if (!risk) {
        return res.status(404).json({
          success: false,
          message: 'Risco não encontrado'
        });
      }

      await risk.update({ ativo: false });

      res.json({
        success: true,
        message: 'Risco desativado com sucesso'
      });
    } catch (error) {
      console.error('Erro ao desativar risco:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  // Listar tipos de risco disponíveis
  async types(req, res) {
    try {
      const types = [
        { value: 'fisico', label: 'Físico' },
        { value: 'quimico', label: 'Químico' },
        { value: 'biologico', label: 'Biológico' },
        { value: 'ergonomico', label: 'Ergonômico' },
        { value: 'psicossocial', label: 'Psicossocial' },
        { value: 'acidente', label: 'Acidente' }
      ];

      res.json({
        success: true,
        data: types
      });
    } catch (error) {
      console.error('Erro ao listar tipos de risco:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

module.exports = new RiskController();
