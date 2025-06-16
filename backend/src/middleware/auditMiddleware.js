const AuditService = require('../services/auditService');

/**
 * Middleware para capturar automaticamente ações para auditoria
 * Deve ser usado após o middleware de autenticação
 */
const auditMiddleware = (action, resourceType) => {
  return async (req, res, next) => {
    // Armazenar dados originais para comparação (em caso de UPDATE)
    req.auditData = {
      action,
      resourceType,
      startTime: Date.now()
    };

    // Interceptar a resposta para capturar o resultado
    const originalSend = res.send;
    const originalJson = res.json;

    res.send = function(data) {
      // Verificar se é um arquivo binário (PDF, imagem, etc.)
      const contentType = res.getHeader('content-type') || '';
      const isBinaryFile = contentType.includes('application/pdf') ||
                          contentType.includes('image/') ||
                          contentType.includes('application/octet-stream') ||
                          Buffer.isBuffer(data);

      if (isBinaryFile) {
        // Para arquivos binários, registrar log sem processar os dados
        captureAuditLogForBinaryFile(req, res);
      } else {
        captureAuditLog(req, res, data);
      }
      return originalSend.call(this, data);
    };

    res.json = function(data) {
      captureAuditLog(req, res, data);
      return originalJson.call(this, data);
    };

    next();
  };
};

/**
 * Captura e registra o log de auditoria para arquivos binários (PDF, imagens, etc.)
 */
async function captureAuditLogForBinaryFile(req, res) {
  try {
    // Só registrar se tiver usuário autenticado
    if (!req.user) return;

    const { action, resourceType, startTime } = req.auditData;
    const duration = Date.now() - startTime;
    const success = res.statusCode >= 200 && res.statusCode < 300;

    // Para arquivos binários, criar descrição específica
    const userEmail = req.user?.email || 'Usuário desconhecido';
    const contentType = res.getHeader('content-type') || '';
    const fileName = res.getHeader('content-disposition') || '';

    let description;
    if (contentType.includes('application/pdf')) {
      description = `${userEmail} gerou PDF`;
    } else if (contentType.includes('image/')) {
      description = `${userEmail} baixou imagem`;
    } else {
      description = `${userEmail} baixou arquivo`;
    }

    // Extrair nome do arquivo se disponível
    let resourceName = 'arquivo';
    if (fileName) {
      const fileNameMatch = fileName.match(/filename="([^"]+)"/);
      if (fileNameMatch) {
        resourceName = fileNameMatch[1];
      }
    }

    // Registrar log de auditoria
    await AuditService.log({
      user: req.user,
      action,
      resourceType,
      resourceId: null,
      resourceName,
      description,
      newValues: {
        contentType,
        fileName: resourceName,
        fileSize: res.getHeader('content-length') || 'unknown'
      },
      req,
      success,
      errorMessage: success ? null : 'Erro ao gerar arquivo',
      duration
    });

  } catch (error) {
    console.error('Erro no middleware de auditoria para arquivo binário:', error);
    // Não quebrar a aplicação se a auditoria falhar
  }
}

/**
 * Captura e registra o log de auditoria baseado na resposta
 */
async function captureAuditLog(req, res, responseData) {
  try {
    // Só registrar se tiver usuário autenticado
    if (!req.user) return;

    const { action, resourceType, startTime } = req.auditData;
    const duration = Date.now() - startTime;
    const success = res.statusCode >= 200 && res.statusCode < 300;

    // Tentar extrair dados da resposta
    let parsedData = responseData;
    if (typeof responseData === 'string') {
      try {
        parsedData = JSON.parse(responseData);
      } catch (e) {
        parsedData = { message: responseData };
      }
    }

    // Determinar descrição baseada na ação e resultado
    let description = generateDescription(action, resourceType, req, parsedData, success);
    let resourceId = null;
    let resourceName = null;
    let newValues = null;
    let errorMessage = null;

    if (success && parsedData) {
      // Extrair dados do recurso criado/atualizado
      if (parsedData.data) {
        resourceId = parsedData.data.id;
        resourceName = parsedData.data.name || 
                      parsedData.data.description || 
                      parsedData.data.email ||
                      `${resourceType} ID: ${resourceId}`;
        newValues = parsedData.data;
      }
    } else {
      errorMessage = parsedData?.message || 'Erro desconhecido';
    }

    // Registrar log de auditoria
    await AuditService.log({
      user: req.user,
      action,
      resourceType,
      resourceId,
      resourceName,
      description,
      newValues,
      req,
      success,
      errorMessage,
      duration
    });

  } catch (error) {
    console.error('Erro no middleware de auditoria:', error);
    // Não quebrar a aplicação se a auditoria falhar
  }
}

/**
 * Gera descrição automática baseada na ação
 */
function generateDescription(action, resourceType, req, responseData, success) {
  const userEmail = req.user?.email || 'Usuário desconhecido';
  
  if (!success) {
    return `${userEmail} tentou ${getActionDescription(action)} ${getResourceDescription(resourceType)} mas falhou`;
  }

  const resourceName = responseData?.data?.name || 
                      responseData?.data?.description || 
                      responseData?.data?.email ||
                      'recurso';

  switch (action) {
    case 'EMPLOYEE_CREATE':
      return `${userEmail} criou o funcionário "${resourceName}"`;
    case 'EMPLOYEE_UPDATE':
      return `${userEmail} atualizou os dados do funcionário "${resourceName}"`;
    case 'EMPLOYEE_DELETE':
      return `${userEmail} excluiu o funcionário "${resourceName}"`;
    case 'EPI_DELIVERY_CREATE':
      return `${userEmail} registrou entrega de EPI`;
    case 'EPI_DELIVERY_UPDATE':
      return `${userEmail} atualizou entrega de EPI`;
    case 'EQUIPMENT_CREATE':
      return `${userEmail} criou o equipamento "${resourceName}"`;
    case 'EQUIPMENT_UPDATE':
      return `${userEmail} atualizou o equipamento "${resourceName}"`;
    case 'ALERT_RESOLVE':
      return `${userEmail} resolveu um alerta`;
    case 'REPORT_GENERATE':
      return `${userEmail} gerou um relatório`;
    default:
      return `${userEmail} realizou ação ${action} em ${resourceType}`;
  }
}

function getActionDescription(action) {
  const actionMap = {
    'EMPLOYEE_CREATE': 'criar',
    'EMPLOYEE_UPDATE': 'atualizar',
    'EMPLOYEE_DELETE': 'excluir',
    'EPI_DELIVERY_CREATE': 'registrar entrega de',
    'EPI_DELIVERY_UPDATE': 'atualizar entrega de',
    'EQUIPMENT_CREATE': 'criar',
    'EQUIPMENT_UPDATE': 'atualizar',
    'EQUIPMENT_DELETE': 'excluir',
    'ALERT_RESOLVE': 'resolver',
    'REPORT_GENERATE': 'gerar relatório de'
  };
  return actionMap[action] || action.toLowerCase();
}

function getResourceDescription(resourceType) {
  const resourceMap = {
    'EMPLOYEE': 'funcionário',
    'EQUIPMENT': 'equipamento',
    'EPI_DELIVERY': 'EPI',
    'ALERT': 'alerta',
    'REPORT': 'relatório',
    'UNIT': 'unidade'
  };
  return resourceMap[resourceType] || resourceType.toLowerCase();
}

/**
 * Middleware específico para capturar dados antes de UPDATE
 */
const captureBeforeUpdate = (model, idField = 'id') => {
  return async (req, res, next) => {
    try {
      const id = req.params[idField];
      if (id && model) {
        const originalData = await model.findByPk(id);
        req.auditData = req.auditData || {};
        req.auditData.originalData = originalData ? originalData.toJSON() : null;
      }
    } catch (error) {
      console.error('Erro ao capturar dados originais:', error);
    }
    next();
  };
};

module.exports = {
  auditMiddleware,
  captureBeforeUpdate
};
