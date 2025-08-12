const { AuditLog } = require('../models');
const cacheService = require('./cacheService');
const SecurityService = require('./securityService');

class AuditService {
  /**
   * Registra uma ação de auditoria
   * @param {Object} params - Parâmetros da auditoria
   * @param {Object} params.user - Usuário que realizou a ação
   * @param {string} params.action - Tipo de ação (enum)
   * @param {string} params.resourceType - Tipo de recurso afetado
   * @param {string} params.resourceId - ID do recurso (opcional)
   * @param {string} params.resourceName - Nome do recurso para identificação
   * @param {string} params.description - Descrição da ação
   * @param {Object} params.oldValues - Valores antes da alteração (opcional)
   * @param {Object} params.newValues - Valores após a alteração (opcional)
   * @param {Object} params.req - Request object para capturar IP e User-Agent
   * @param {boolean} params.success - Se a ação foi bem-sucedida (default: true)
   * @param {string} params.errorMessage - Mensagem de erro (opcional)
   * @param {number} params.duration - Duração da operação em ms (opcional)
   */
  static async log({
    user,
    action,
    resourceType,
    resourceId = null,
    resourceName = null,
    description,
    oldValues = null,
    newValues = null,
    req = null,
    success = true,
    errorMessage = null,
    duration = null
  }) {
    try {
      const auditData = {
        userId: user.id,
        userEmail: user.email,
        userName: user.name || user.email,
        action,
        resourceType,
        resourceId,
        resourceName,
        description,
        oldValues: oldValues ? this.sanitizeData(oldValues) : null,
        newValues: newValues ? this.sanitizeData(newValues) : null,
        ipAddress: req ? this.getClientIP(req) : null,
        userAgent: req ? req.get('User-Agent') : null,
        companyId: user.Company?.id || user.companyId || null,
        unitId: user.selectedUnitId || null,
        success,
        errorMessage,
        duration
      };

      const auditLog = await AuditLog.create(auditData);

      // Invalidar cache de auditoria para a empresa
      if (auditData.companyId) {
        await cacheService.invalidateAuditCache(auditData.companyId);
      }

      // Análise de segurança para ações críticas
      if (this.isCriticalAction(action)) {
        try {
          const securityAnalysis = await SecurityService.performSecurityAnalysis(
            user.id,
            user.email,
            auditData.ipAddress,
            action
          );

          // Log de segurança se risco alto
          if (securityAnalysis.overallRisk === 'HIGH' || securityAnalysis.overallRisk === 'CRITICAL') {
            console.warn(`🚨 ATIVIDADE SUSPEITA DETECTADA:`, {
              user: user.email,
              action,
              risk: securityAnalysis.overallRisk,
              details: securityAnalysis
            });
          }
        } catch (securityError) {
          console.error('Erro na análise de segurança:', securityError);
        }
      }

      return auditLog;
    } catch (error) {
      // Se falhar ao criar log de auditoria, registrar no console mas não quebrar a aplicação
      const logger = require('../utils/logger');
      logger.error('Erro ao criar log de auditoria', error);
      return null;
    }
  }

  /**
   * Sanitiza dados sensíveis antes de armazenar no log
   */
  static sanitizeData(data) {
    if (!data || typeof data !== 'object') return data;

    const sensitiveFields = ['password', 'token', 'secret', 'key', 'signature'];
    const visited = new WeakSet(); // Proteção contra referências circulares

    const sanitizeObject = (obj) => {
      // Evitar referências circulares
      if (visited.has(obj)) {
        return '[REFERÊNCIA_CIRCULAR]';
      }
      visited.add(obj);

      // Criar cópia do objeto
      const sanitized = Array.isArray(obj) ? [] : {};

      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          const lowerKey = key.toLowerCase();

          // Remover campos sensíveis
          if (sensitiveFields.some(field => lowerKey.includes(field))) {
            sanitized[key] = '[DADOS_SENSÍVEIS_REMOVIDOS]';
          }
          // Recursivamente sanitizar objetos aninhados
          else if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitized[key] = sanitizeObject(obj[key]);
          }
          // Copiar valores primitivos
          else {
            sanitized[key] = obj[key];
          }
        }
      }

      return sanitized;
    };

    return sanitizeObject(data);
  }

  /**
   * Extrai o IP real do cliente considerando proxies
   */
  static getClientIP(req) {
    return req.ip ||
           req.connection?.remoteAddress ||
           req.socket?.remoteAddress ||
           (req.connection?.socket ? req.connection.socket.remoteAddress : null);
  }

  /**
   * Verificar se é uma ação crítica que requer análise de segurança
   */
  static isCriticalAction(action) {
    const criticalActions = [
      'LOGIN',
      'EMPLOYEE_DELETE',
      'EQUIPMENT_DELETE',
      'UNIT_DELETE',
      'PASSWORD_CHANGE',
      'PASSWORD_RESET'
    ];
    return criticalActions.includes(action);
  }

  /**
   * Métodos de conveniência para ações específicas
   */

  // Login/Logout
  static async logLogin(user, req, success = true, errorMessage = null) {
    return this.log({
      user: user || { id: 'unknown', email: 'unknown', companyId: null },
      action: 'LOGIN',
      resourceType: 'SYSTEM',
      description: success ? 
        `Usuário ${user?.email} fez login com sucesso` : 
        `Tentativa de login falhada para ${user?.email || 'usuário desconhecido'}`,
      req,
      success,
      errorMessage
    });
  }

  static async logLogout(user, req) {
    return this.log({
      user,
      action: 'LOGOUT',
      resourceType: 'SYSTEM',
      description: `Usuário ${user.email} fez logout`,
      req
    });
  }

  // Funcionários
  static async logEmployeeCreate(user, employee, req) {
    return this.log({
      user,
      action: 'EMPLOYEE_CREATE',
      resourceType: 'EMPLOYEE',
      resourceId: employee.id,
      resourceName: employee.name,
      description: `Funcionário "${employee.name}" foi criado`,
      newValues: employee,
      req
    });
  }

  static async logEmployeeUpdate(user, employee, oldValues, newValues, req) {
    return this.log({
      user,
      action: 'EMPLOYEE_UPDATE',
      resourceType: 'EMPLOYEE',
      resourceId: employee.id,
      resourceName: employee.name,
      description: `Funcionário "${employee.name}" foi atualizado`,
      oldValues,
      newValues,
      req
    });
  }

  static async logEmployeeDelete(user, employee, req) {
    return this.log({
      user,
      action: 'EMPLOYEE_DELETE',
      resourceType: 'EMPLOYEE',
      resourceId: employee.id,
      resourceName: employee.name,
      description: `Funcionário "${employee.name}" foi excluído`,
      oldValues: employee,
      req
    });
  }

  // Entregas de EPI
  static async logEpiDeliveryCreate(user, delivery, employee, equipment, req) {
    return this.log({
      user,
      action: 'EPI_DELIVERY_CREATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `${equipment.description} para ${employee.name}`,
      description: `EPI "${equipment.description}" entregue para "${employee.name}"`,
      newValues: {
        employeeName: employee.name,
        equipmentDescription: equipment.description,
        equipmentCA: equipment.ca,
        deliveryDate: delivery.deliveryDate,
        quantity: delivery.quantity
      },
      req
    });
  }

  static async logEpiDeliveryUpdate(user, delivery, oldValues, newValues, req) {
    return this.log({
      user,
      action: 'EPI_DELIVERY_UPDATE',
      resourceType: 'EPI_DELIVERY',
      resourceId: delivery.id,
      resourceName: `Entrega ID: ${delivery.id}`,
      description: `Entrega de EPI foi atualizada`,
      oldValues,
      newValues,
      req
    });
  }

  // Equipamentos
  static async logEquipmentCreate(user, equipment, req) {
    return this.log({
      user,
      action: 'EQUIPMENT_CREATE',
      resourceType: 'EQUIPMENT',
      resourceId: equipment.id,
      resourceName: equipment.description,
      description: `Equipamento "${equipment.description}" (CA: ${equipment.ca}) foi criado`,
      newValues: equipment,
      req
    });
  }

  // Alertas
  static async logAlertResolve(user, alert, req) {
    return this.log({
      user,
      action: 'ALERT_RESOLVE',
      resourceType: 'ALERT',
      resourceId: alert.id,
      resourceName: `Alerta para ${alert.employeeName}`,
      description: `Alerta resolvido para funcionário "${alert.employeeName}"`,
      req
    });
  }

  // Relatórios
  static async logReportGenerate(user, reportType, filters, req) {
    return this.log({
      user,
      action: 'REPORT_GENERATE',
      resourceType: 'REPORT',
      resourceName: reportType,
      description: `Relatório "${reportType}" foi gerado`,
      newValues: { reportType, filters },
      req
    });
  }
}

module.exports = AuditService;
