const crypto = require('crypto');
const { DigitalConfirmation, Employee, Company, Unit, Equipment, Training, User } = require('../models');
const whatsappService = require('./whatsappService');
const geocodingService = require('./geocoding.service');

class ConfirmationService {
  constructor() {
    this.tokenLength = 32;
    this.defaultExpirationDays = 7;
    this.maxAttempts = 5;
  }

  /**
   * Gerar token único para confirmação
   */
  generateToken() {
    return crypto.randomBytes(this.tokenLength).toString('hex');
  }

  /**
   * Calcular data de expiração
   */
  calculateExpirationDate(days = this.defaultExpirationDays) {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + days);
    return expirationDate;
  }

  /**
   * Gerar código de verificação único para confirmação
   */
  generateVerificationCode(type, timestamp, token) {
    // Formato: CONF-EPI-20250610112833-A7F2 ou CONF-TRE-20250610112833-A7F2
    const dateStr = timestamp.toISOString().replace(/[-:T.]/g, '').substring(0, 14); // YYYYMMDDHHMMSS
    const hashShort = token.substring(token.length - 4).toUpperCase(); // Últimos 4 caracteres do token

    // Mapear tipos para códigos mais compactos
    const typeMap = {
      'EPI': 'EPI',
      'TRAINING': 'TRE',
      'ALERT': 'ALE',
      'AUDIT': 'AUD',
      'FICHA': 'FICHA'
    };

    const shortType = typeMap[type.toUpperCase()] || type.toUpperCase();
    return `CONF-${shortType}-${dateStr}-${hashShort}`;
  }

  /**
   * Criar confirmação digital para EPI
   */
  async createEpiConfirmation({
    employeeId,
    documentId, // ID da entrega de EPI
    whatsappNumber,
    companyId,
    unitId = null,
    expirationDays = this.defaultExpirationDays
  }) {
    try {
      console.log(`🚀 [CONFIRMATION SERVICE] === INICIANDO CRIAÇÃO DE CONFIRMAÇÃO EPI ===`);
      console.log(`📱 [CONFIRMATION SERVICE] Parâmetros recebidos:`, {
        employeeId,
        documentId,
        whatsappNumber,
        companyId,
        unitId,
        expirationDays
      });

      // Buscar dados do funcionário
      console.log(`👤 [CONFIRMATION SERVICE] Buscando dados do funcionário: ${employeeId}`);
      const employee = await Employee.findByPk(employeeId, {
        include: [
          { model: Company },
          { model: Unit, as: 'unit' }
        ]
      });

      if (!employee) {
        console.log(`❌ [CONFIRMATION SERVICE] Funcionário não encontrado: ${employeeId}`);
        throw new Error('Funcionário não encontrado');
      }

      console.log(`✅ [CONFIRMATION SERVICE] Funcionário encontrado:`, {
        id: employee.id,
        name: employee.name,
        phone: employee.phone,
        companyId: employee.CompanyId
      });

      // Buscar dados da entrega de EPI
      console.log(`📦 [CONFIRMATION SERVICE] Buscando dados da entrega: ${documentId}`);
      const { EquipmentDelivery } = require('../models');
      const delivery = await EquipmentDelivery.findByPk(documentId, {
        include: [{ model: Equipment }]
      });

      if (!delivery) {
        console.log(`❌ [CONFIRMATION SERVICE] Entrega de EPI não encontrada: ${documentId}`);
        throw new Error('Entrega de EPI não encontrada');
      }

      console.log(`✅ [CONFIRMATION SERVICE] Entrega encontrada:`, {
        id: delivery.id,
        equipmentId: delivery.EquipmentId,
        equipmentDescription: delivery.Equipment?.description,
        deliveryType: delivery.deliveryType
      });

      // Obter CompanyId do funcionário se não fornecido
      const finalCompanyId = companyId || employee.CompanyId;

      if (!finalCompanyId) {
        throw new Error('CompanyId não encontrado');
      }

      // Gerar token único
      const token = this.generateToken();
      const expiresAt = this.calculateExpirationDate(expirationDays);

      // Usar matrícula do funcionário para confirmação
      const employeeMatricula = employee.matricula || '';

      if (!employeeMatricula) {
        throw new Error('Funcionário não possui matrícula cadastrada');
      }

      // Criar registro de confirmação
      const confirmation = await DigitalConfirmation.create({
        token,
        type: 'EPI',
        employeeId,
        documentId,
        whatsappNumber,
        cpf: employeeMatricula, // Usar matrícula para confirmação
        status: 'pending',
        expiresAt,
        CompanyId: finalCompanyId,
        UnitId: unitId || employee.UnitId,
        metadata: {
          equipmentDescription: delivery.Equipment?.description,
          deliveryDate: delivery.deliveryDate,
          createdBy: 'system'
        }
      });

      // Enviar WhatsApp de confirmação
      console.log(`📱 [CONFIRMATION SERVICE] Preparando envio de WhatsApp:`, {
        employeePhone: whatsappNumber,
        employeeName: employee.name,
        equipmentDescription: delivery.Equipment?.description,
        confirmationToken: token,
        companyName: employee.Company?.name,
        unitName: employee.unit?.name,
        deliveryType: delivery.deliveryType
      });

      const whatsappResult = await whatsappService.sendEpiConfirmation({
        employeePhone: whatsappNumber,
        employeeName: employee.name,
        equipmentDescription: delivery.Equipment?.description || 'EPI não especificado',
        confirmationToken: token,
        companyName: employee.Company?.name || 'Empresa',
        unitName: employee.unit?.name || null,
        deliveryType: delivery.deliveryType || 'entrega'
      });

      console.log(`📱 [CONFIRMATION SERVICE] Resultado do WhatsApp:`, {
        success: whatsappResult.success,
        error: whatsappResult.error,
        messageId: whatsappResult.messageId
      });

      console.log('✅ [CONFIRMATION SERVICE] Confirmação digital de EPI criada:', confirmation.id);

      return {
        success: true,
        confirmationId: confirmation.id,
        token,
        expiresAt,
        whatsappSent: whatsappResult.success,
        whatsappError: whatsappResult.error
      };
    } catch (error) {
      console.error('❌ Erro ao criar confirmação de EPI:', error);
      throw error;
    }
  }

  /**
   * Criar confirmação digital para treinamento
   */
  async createTrainingConfirmation({
    employeeId,
    documentId, // ID da entrega de treinamento
    whatsappNumber,
    companyId,
    unitId = null,
    expirationDays = this.defaultExpirationDays
  }) {
    try {
      console.log(`📱 Criando confirmação digital de treinamento para funcionário: ${employeeId}`);

      // Buscar dados do funcionário
      const employee = await Employee.findByPk(employeeId, {
        include: [
          { model: Company },
          { model: Unit, as: 'unit' }
        ]
      });

      if (!employee) {
        throw new Error('Funcionário não encontrado');
      }

      // Buscar dados da entrega de treinamento
      const { TrainingDelivery } = require('../models');
      const delivery = await TrainingDelivery.findByPk(documentId, {
        include: [{ model: Training, as: 'training' }]
      });

      if (!delivery) {
        throw new Error('Entrega de treinamento não encontrada');
      }

      // Obter CompanyId do funcionário se não fornecido
      const finalCompanyId = companyId || employee.CompanyId;

      if (!finalCompanyId) {
        throw new Error('CompanyId não encontrado');
      }

      // Gerar token único
      const token = this.generateToken();
      const expiresAt = this.calculateExpirationDate(expirationDays);

      // Usar matrícula do funcionário para confirmação
      const employeeMatricula = employee.matricula || '';

      if (!employeeMatricula) {
        throw new Error('Funcionário não possui matrícula cadastrada');
      }

      // Criar registro de confirmação
      const confirmation = await DigitalConfirmation.create({
        token,
        type: 'TRAINING',
        employeeId,
        documentId,
        whatsappNumber,
        cpf: employeeMatricula, // Usar matrícula para confirmação
        status: 'pending',
        expiresAt,
        CompanyId: finalCompanyId,
        UnitId: unitId || employee.UnitId,
        metadata: {
          trainingName: delivery.training?.name,
          trainingDate: delivery.trainingDate,
          createdBy: 'system'
        }
      });

      // Enviar WhatsApp de confirmação
      const whatsappResult = await whatsappService.sendTrainingConfirmation({
        employeePhone: whatsappNumber,
        employeeName: employee.name,
        trainingName: delivery.training?.name || 'Treinamento não especificado',
        confirmationToken: token,
        companyName: employee.Company?.name || 'Empresa',
        unitName: employee.unit?.name || null,
        trainingDate: delivery.trainingDate
      });

      console.log('✅ Confirmação digital de treinamento criada:', confirmation.id);

      return {
        success: true,
        confirmationId: confirmation.id,
        token,
        expiresAt,
        whatsappSent: whatsappResult.success,
        whatsappError: whatsappResult.error
      };
    } catch (error) {
      console.error('❌ Erro ao criar confirmação de treinamento:', error);
      throw error;
    }
  }

  /**
   * Criar confirmação digital para ficha de EPI
   */
  async createFichaConfirmation({
    employeeId,
    whatsappNumber,
    companyId,
    unitId = null,
    expirationDays = this.defaultExpirationDays,
    transaction = null
  }) {
    try {
      console.log(`📱 Criando confirmação digital de ficha de EPI para funcionário: ${employeeId}`);

      // Buscar dados do funcionário
      const employee = await Employee.findByPk(employeeId, {
        include: [
          { model: Company },
          { model: Unit, as: 'unit' }
        ],
        transaction // Usar a transação se fornecida
      });

      if (!employee) {
        throw new Error('Funcionário não encontrado');
      }

      // Obter CompanyId do funcionário se não fornecido
      const finalCompanyId = companyId || employee.CompanyId;

      if (!finalCompanyId) {
        throw new Error('CompanyId não encontrado');
      }

      // Gerar token único
      const token = this.generateToken();
      const expiresAt = this.calculateExpirationDate(expirationDays);

      // Usar matrícula do funcionário para confirmação
      const employeeMatricula = employee.matricula || '';

      if (!employeeMatricula) {
        throw new Error('Funcionário não possui matrícula cadastrada');
      }

      // Criar registro de confirmação
      const confirmation = await DigitalConfirmation.create({
        token,
        type: 'FICHA',
        employeeId,
        documentId: employeeId, // Para ficha, usar o próprio ID do funcionário
        whatsappNumber,
        cpf: employeeMatricula, // Usar matrícula para confirmação
        status: 'pending',
        expiresAt,
        CompanyId: finalCompanyId,
        UnitId: unitId || employee.UnitId,
        metadata: {
          employeeName: employee.name,
          employeeMatricula: employee.matricula,
          createdBy: 'system',
          fichaCreationDate: new Date()
        }
      }, { transaction }); // Usar a transação se fornecida

      console.log(`✅ Confirmação de ficha criada com ID: ${confirmation.id}`);

      // Enviar WhatsApp de confirmação
      console.log('📱 [CONFIRMATION SERVICE] === ENVIANDO WHATSAPP DE CONFIRMAÇÃO ===');
      console.log('📱 [CONFIRMATION SERVICE] Telefone:', whatsappNumber);
      console.log('👤 [CONFIRMATION SERVICE] Nome:', employee.name);
      console.log('🆔 [CONFIRMATION SERVICE] Matrícula:', employee.matricula);
      console.log('🔑 [CONFIRMATION SERVICE] Token:', token);
      console.log('🏢 [CONFIRMATION SERVICE] Empresa:', employee.Company?.name || 'Empresa');
      console.log('🏭 [CONFIRMATION SERVICE] Unidade:', employee.unit?.name || null);

      const whatsappResult = await whatsappService.sendFichaConfirmation({
        employeePhone: whatsappNumber,
        employeeName: employee.name,
        employeeMatricula: employee.matricula,
        confirmationToken: token,
        companyName: employee.Company?.name || 'Empresa',
        unitName: employee.unit?.name || null
      });

      console.log('📱 [CONFIRMATION SERVICE] Resultado do WhatsApp:', {
        success: whatsappResult.success,
        error: whatsappResult.error,
        messageId: whatsappResult.messageId
      });

      return {
        success: true,
        confirmationId: confirmation.id,
        token,
        expiresAt,
        whatsappSent: whatsappResult.success,
        whatsappError: whatsappResult.error
      };

    } catch (error) {
      console.error('❌ Erro ao criar confirmação de ficha:', error);
      throw error;
    }
  }

  /**
   * Validar token de confirmação
   */
  async validateToken(token) {
    try {
      const confirmation = await DigitalConfirmation.findOne({
        where: { token },
        include: [
          {
            model: Employee,
            include: [
              { model: Company },
              { model: Unit, as: 'unit' }
            ]
          }
        ]
      });

      if (!confirmation) {
        return {
          valid: false,
          error: 'Token não encontrado'
        };
      }

      // Verificar se já foi confirmado
      if (confirmation.status === 'confirmed') {
        return {
          valid: false,
          error: 'Esta confirmação já foi processada',
          alreadyConfirmed: true,
          confirmedAt: confirmation.confirmedAt
        };
      }

      // Verificar se expirou
      if (new Date() > confirmation.expiresAt) {
        // Marcar como expirado
        await confirmation.update({ status: 'expired' });
        
        return {
          valid: false,
          error: 'Token expirado',
          expired: true,
          expiresAt: confirmation.expiresAt
        };
      }

      // Verificar tentativas excessivas
      if (confirmation.attemptCount >= this.maxAttempts) {
        return {
          valid: false,
          error: 'Muitas tentativas. Token bloqueado.',
          blocked: true
        };
      }

      return {
        valid: true,
        confirmation: {
          id: confirmation.id,
          type: confirmation.type,
          employee: {
            id: confirmation.Employee.id,
            name: confirmation.Employee.name,
            matricula: confirmation.Employee.matricula
          },
          metadata: confirmation.metadata,
          expiresAt: confirmation.expiresAt
        }
      };
    } catch (error) {
      console.error('❌ Erro ao validar token:', error);
      throw error;
    }
  }

  /**
   * Processar confirmação
   */
  async processConfirmation(token, cpf, metadata = {}) {
    try {
      console.log(`🔍 Processando confirmação para token: ${token.substring(0, 8)}...`);

      // Validar token
      const validation = await this.validateToken(token);
      if (!validation.valid) {
        return validation;
      }

      const confirmation = await DigitalConfirmation.findOne({
        where: { token },
        include: [{ model: Employee }]
      });

      // Incrementar contador de tentativas
      await confirmation.update({
        attemptCount: confirmation.attemptCount + 1,
        lastAttemptAt: new Date()
      });

      // Validar matrícula
      const employeeMatricula = confirmation.cpf; // Campo 'cpf' agora armazena a matrícula
      console.log(`🔍 Debug Matrícula - Esperado: "${employeeMatricula}", Recebido: "${cpf}"`);

      if (employeeMatricula !== cpf) {
        console.log(`❌ Matrícula não confere - Esperado: "${employeeMatricula}", Recebido: "${cpf}"`);
        return {
          success: false,
          error: 'Matrícula não confere com o funcionário',
          invalidMatricula: true
        };
      }

      // Processar confirmação
      const confirmedAt = new Date();

      // Gerar código de verificação único
      const verificationCode = this.generateVerificationCode(
        confirmation.type,
        confirmedAt,
        confirmation.token
      );

      // Processar dados de geolocalização se disponíveis
      const geoData = metadata.geolocation ? {
        latitude: metadata.geolocation.latitude,
        longitude: metadata.geolocation.longitude,
        accuracy: metadata.geolocation.accuracy,
        timestamp: metadata.geolocation.timestamp
      } : null;

      // Processar informações do dispositivo
      const deviceInfo = this.parseUserAgent(metadata.userAgent);

      await confirmation.update({
        status: 'confirmed',
        confirmedAt: confirmedAt,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        confirmationData: {
          ...metadata,
          confirmedAt: confirmedAt,
          geolocation: geoData,
          deviceInfo: deviceInfo,
          method: 'whatsapp',
          verificationCode: verificationCode,
          timestamp: new Date().toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      });

      // Atualizar o campo signature da entrega relacionada
      if (confirmation.type === 'EPI') {
        const { EquipmentDelivery } = require('../models');
        await EquipmentDelivery.update(
          { signature: verificationCode },
          { where: { id: confirmation.documentId } }
        );
        console.log('✅ Campo signature da entrega atualizado com código:', verificationCode);
      } else if (confirmation.type === 'TRAINING') {
        const { TrainingDelivery } = require('../models');
        await TrainingDelivery.update(
          { employeeSignature: verificationCode },
          { where: { id: confirmation.documentId } }
        );
        console.log('✅ Campo employeeSignature do treinamento atualizado com código:', verificationCode);
      } else if (confirmation.type === 'FICHA') {
        // 🎯 CORREÇÃO CRÍTICA: Salvar código de confirmação da ficha no Employee
        const { Employee } = require('../models');
        await Employee.update(
          { fichaConfirmationCode: verificationCode },
          { where: { id: confirmation.employeeId } }
        );
        console.log('✅ Campo fichaConfirmationCode do funcionário atualizado com código:', verificationCode);
      }

      console.log('✅ Confirmação processada com sucesso:', confirmation.id);
      console.log('🔑 Código de verificação gerado:', verificationCode);

      return {
        success: true,
        confirmation: {
          id: confirmation.id,
          type: confirmation.type,
          confirmedAt: confirmation.confirmedAt,
          verificationCode: verificationCode,
          employee: {
            name: confirmation.Employee.name,
            matricula: confirmation.Employee.matricula
          }
        }
      };
    } catch (error) {
      console.error('❌ Erro ao processar confirmação:', error);
      throw error;
    }
  }

  /**
   * Listar confirmações com filtros
   */
  async getConfirmations(companyId, filters = {}) {
    try {
      if (!companyId) {
        throw new Error('CompanyId é obrigatório para buscar confirmações');
      }

      const { unitId, type, status, page = 1, limit = 50 } = filters;

      const whereClause = {
        CompanyId: companyId
      };

      if (unitId) {
        whereClause.UnitId = unitId;
      }

      if (type) {
        whereClause.type = type;
      }

      if (status) {
        whereClause.status = status;
      }

      const offset = (page - 1) * limit;

      const result = await DigitalConfirmation.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Employee,
            attributes: ['id', 'name', 'matricula', 'phone']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      return result;
    } catch (error) {
      console.error('❌ Erro ao buscar confirmações:', error);
      throw error;
    }
  }

  /**
   * Listar confirmações pendentes
   */
  async getPendingConfirmations(companyId, unitId = null) {
    try {
      if (!companyId) {
        throw new Error('CompanyId é obrigatório para buscar confirmações pendentes');
      }

      const whereClause = {
        CompanyId: companyId,
        status: 'pending',
        expiresAt: {
          [require('sequelize').Op.gt]: new Date()
        }
      };

      if (unitId) {
        whereClause.UnitId = unitId;
      }

      const confirmations = await DigitalConfirmation.findAll({
        where: whereClause,
        include: [
          {
            model: Employee,
            attributes: ['id', 'name', 'matricula']
          }
        ],
        order: [['createdAt', 'DESC']]
      });

      return confirmations;
    } catch (error) {
      console.error('❌ Erro ao buscar confirmações pendentes:', error);
      throw error;
    }
  }

  /**
   * Reenviar confirmação via WhatsApp
   */
  async resendConfirmation(confirmationId) {
    try {
      const confirmation = await DigitalConfirmation.findByPk(confirmationId, {
        include: [
          {
            model: Employee,
            include: [
              { model: Company },
              { model: Unit, as: 'unit' }
            ]
          }
        ]
      });

      if (!confirmation) {
        throw new Error('Confirmação não encontrada');
      }

      // Permitir reenvio apenas para confirmações pendentes ou expiradas
      if (confirmation.status !== 'pending' && confirmation.status !== 'expired') {
        throw new Error('Confirmação não pode ser reenviada. Status atual: ' + confirmation.status);
      }

      // Se a confirmação expirou, renovar o prazo de expiração
      if (new Date() > confirmation.expiresAt || confirmation.status === 'expired') {
        const newExpirationDate = new Date();
        newExpirationDate.setDate(newExpirationDate.getDate() + this.defaultExpirationDays);

        await confirmation.update({
          status: 'pending',
          expiresAt: newExpirationDate,
          updatedAt: new Date()
        });

        console.log(`🔄 Confirmação expirada renovada. Nova data de expiração: ${newExpirationDate}`);
      }

      // Reenviar WhatsApp baseado no tipo
      const whatsappService = require('./whatsappService');
      let whatsappResult;

      if (confirmation.type === 'EPI') {
        whatsappResult = await whatsappService.sendEpiConfirmation({
          employeePhone: confirmation.whatsappNumber,
          employeeName: confirmation.Employee.name,
          equipmentDescription: confirmation.metadata?.equipmentDescription || 'EPI',
          confirmationToken: confirmation.token,
          companyName: confirmation.Employee.Company?.name || 'Empresa',
          unitName: confirmation.Employee.unit?.name || null
        });
      } else if (confirmation.type === 'TRAINING') {
        whatsappResult = await whatsappService.sendTrainingConfirmation({
          employeePhone: confirmation.whatsappNumber,
          employeeName: confirmation.Employee.name,
          trainingName: confirmation.metadata?.trainingName || 'Treinamento',
          confirmationToken: confirmation.token,
          companyName: confirmation.Employee.Company?.name || 'Empresa',
          unitName: confirmation.Employee.unit?.name || null,
          trainingDate: confirmation.metadata?.trainingDate || new Date()
        });
      } else if (confirmation.type === 'FICHA') {
        whatsappResult = await whatsappService.sendFichaConfirmation({
          employeePhone: confirmation.whatsappNumber,
          employeeName: confirmation.Employee.name,
          employeeMatricula: confirmation.metadata?.employeeMatricula || 'N/A',
          confirmationToken: confirmation.token,
          companyName: confirmation.Employee.Company?.name || 'Empresa',
          unitName: confirmation.Employee.unit?.name || null
        });
      }

      console.log('✅ Confirmação WhatsApp reenviada:', confirmation.id);

      return {
        success: true,
        whatsappResult
      };
    } catch (error) {
      console.error('❌ Erro ao reenviar confirmação:', error);
      throw error;
    }
  }

  /**
   * Limpar confirmações expiradas
   */
  async cleanupExpiredConfirmations() {
    try {
      const expiredCount = await DigitalConfirmation.update(
        { status: 'expired' },
        {
          where: {
            status: 'pending',
            expiresAt: {
              [require('sequelize').Op.lt]: new Date()
            }
          }
        }
      );

      console.log(`🧹 ${expiredCount[0]} confirmações expiradas marcadas`);
      return expiredCount[0];
    } catch (error) {
      console.error('❌ Erro ao limpar confirmações expiradas:', error);
      throw error;
    }
  }

  /**
   * Analisar User Agent para extrair informações do dispositivo
   */
  parseUserAgent(userAgent) {
    if (!userAgent) return null;

    const deviceInfo = {
      browser: 'Desconhecido',
      browserVersion: 'Desconhecido',
      os: 'Desconhecido',
      osVersion: 'Desconhecido',
      device: 'Desconhecido',
      isMobile: false,
      isTablet: false,
      isDesktop: false
    };

    try {
      // Detectar navegador
      if (userAgent.includes('Chrome')) {
        deviceInfo.browser = 'Chrome';
        const match = userAgent.match(/Chrome\/([0-9.]+)/);
        if (match) deviceInfo.browserVersion = match[1];
      } else if (userAgent.includes('Firefox')) {
        deviceInfo.browser = 'Firefox';
        const match = userAgent.match(/Firefox\/([0-9.]+)/);
        if (match) deviceInfo.browserVersion = match[1];
      } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
        deviceInfo.browser = 'Safari';
        const match = userAgent.match(/Version\/([0-9.]+)/);
        if (match) deviceInfo.browserVersion = match[1];
      } else if (userAgent.includes('Edge')) {
        deviceInfo.browser = 'Edge';
        const match = userAgent.match(/Edge\/([0-9.]+)/);
        if (match) deviceInfo.browserVersion = match[1];
      }

      // Detectar sistema operacional
      if (userAgent.includes('Windows NT')) {
        deviceInfo.os = 'Windows';
        const match = userAgent.match(/Windows NT ([0-9.]+)/);
        if (match) {
          const version = match[1];
          if (version === '10.0') deviceInfo.osVersion = '10';
          else if (version === '6.3') deviceInfo.osVersion = '8.1';
          else if (version === '6.2') deviceInfo.osVersion = '8';
          else if (version === '6.1') deviceInfo.osVersion = '7';
          else deviceInfo.osVersion = version;
        }
      } else if (userAgent.includes('Mac OS X')) {
        deviceInfo.os = 'macOS';
        const match = userAgent.match(/Mac OS X ([0-9_]+)/);
        if (match) deviceInfo.osVersion = match[1].replace(/_/g, '.');
      } else if (userAgent.includes('Android')) {
        deviceInfo.os = 'Android';
        const match = userAgent.match(/Android ([0-9.]+)/);
        if (match) deviceInfo.osVersion = match[1];
      } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
        deviceInfo.os = 'iOS';
        const match = userAgent.match(/OS ([0-9_]+)/);
        if (match) deviceInfo.osVersion = match[1].replace(/_/g, '.');
      } else if (userAgent.includes('Linux')) {
        deviceInfo.os = 'Linux';
      }

      // Detectar tipo de dispositivo
      if (userAgent.includes('Mobile') || userAgent.includes('Android')) {
        deviceInfo.isMobile = true;
        deviceInfo.device = 'Mobile';
      } else if (userAgent.includes('iPad') || userAgent.includes('Tablet')) {
        deviceInfo.isTablet = true;
        deviceInfo.device = 'Tablet';
      } else {
        deviceInfo.isDesktop = true;
        deviceInfo.device = 'Desktop';
      }

    } catch (error) {
      console.error('Erro ao analisar User Agent:', error);
    }

    return deviceInfo;
  }

  /**
   * Buscar confirmação por código de verificação
   */
  async searchByVerificationCode(verificationCode, companyId) {
    try {
      console.log(`🔍 Buscando confirmação pelo código: ${verificationCode}`);

      // Buscar na tabela de confirmações digitais pelo código de verificação
      // O código está armazenado em confirmationData.verificationCode
      const { Op } = require('sequelize');
      const confirmation = await DigitalConfirmation.findOne({
        where: {
          CompanyId: companyId,
          [Op.or]: [
            // Buscar pelo código no campo confirmationData
            {
              confirmationData: {
                verificationCode: verificationCode
              }
            },
            // Buscar pelo token (para compatibilidade com códigos antigos)
            {
              token: verificationCode
            }
          ]
        },
        include: [
          {
            model: Employee,
            attributes: ['id', 'name', 'matricula', 'phone'],
            include: [
              { model: Unit, as: 'unit', attributes: ['id', 'name'] }
            ]
          }
        ]
      });

      if (!confirmation) {
        // Se não encontrou na tabela de confirmações, buscar nas entregas de EPI
        const { EquipmentDelivery } = require('../models');
        const delivery = await EquipmentDelivery.findOne({
          where: {
            signature: verificationCode
          },
          include: [
            {
              model: Employee,
              attributes: ['id', 'name', 'matricula', 'phone'],
              where: { CompanyId: companyId },
              include: [
                { model: Unit, as: 'unit', attributes: ['id', 'name'] }
              ]
            },
            {
              model: Equipment,
              attributes: ['id', 'description', 'ca', 'protectionType']
            }
          ]
        });

        if (!delivery) {
          // Se não encontrou nas entregas de EPI, buscar nas entregas de treinamento
          const { TrainingDelivery } = require('../models');
          const trainingDelivery = await TrainingDelivery.findOne({
            where: {
              employeeSignature: verificationCode
            },
            include: [
              {
                model: Employee,
                as: 'employee',
                attributes: ['id', 'name', 'matricula', 'phone'],
                where: { CompanyId: companyId },
                include: [
                  { model: Unit, as: 'unit', attributes: ['id', 'name'] }
                ]
              },
              {
                model: Training,
                as: 'training',
                attributes: ['id', 'name', 'category', 'normativeReference']
              }
            ]
          });

          if (!trainingDelivery) {
            return {
              success: false,
              message: 'Confirmação não encontrada'
            };
          }

          // Buscar dados do usuário responsável
          const registeredByUser = await User.findByPk(trainingDelivery.registeredBy, {
            attributes: ['id', 'name', 'email']
          });

          // Retornar dados da entrega de treinamento
          return {
            success: true,
            data: {
              id: trainingDelivery.id,
              verificationCode: trainingDelivery.employeeSignature,
              type: 'TRAINING',
              status: 'confirmed',
              confirmedAt: trainingDelivery.confirmationDate || trainingDelivery.trainingDate,
              employee: trainingDelivery.employee,
              training: trainingDelivery.training,
              trainingDate: trainingDelivery.trainingDate,
              instructorName: trainingDelivery.instructorName,
              instructorEntity: trainingDelivery.instructorEntity,
              expirationDate: trainingDelivery.expirationDate,
              registeredBy: registeredByUser?.name || registeredByUser?.email || 'Sistema',
              registeredByUser: registeredByUser,
              source: 'training_delivery'
            }
          };
        }

        // Buscar dados do usuário responsável
        const registeredByUser = await User.findByPk(delivery.registeredBy, {
          attributes: ['id', 'name', 'email']
        });

        // Retornar dados da entrega de EPI
        return {
          success: true,
          data: {
            id: delivery.id,
            verificationCode: delivery.signature,
            type: 'EPI',
            status: 'confirmed',
            confirmedAt: delivery.deliveryDate,
            employee: delivery.Employee,
            equipment: delivery.Equipment,
            deliveryDate: delivery.deliveryDate,
            returnDate: delivery.returnDate,
            expirationDate: delivery.expirationDate,
            deliveryType: delivery.deliveryType, // ENTREGA ou DEVOLUÇÃO
            registeredBy: registeredByUser?.name || registeredByUser?.email || 'Sistema',
            registeredByUser: registeredByUser,
            source: 'equipment_delivery'
          }
        };
      }

      // Buscar dados relacionados baseado no tipo
      let relatedData = null;
      if (confirmation.type === 'EPI') {
        const { EquipmentDelivery } = require('../models');
        relatedData = await EquipmentDelivery.findByPk(confirmation.documentId, {
          include: [
            { model: Equipment },
            {
              model: User,
              as: 'registeredByUser',
              attributes: ['id', 'name', 'email']
            }
          ]
        });
      } else if (confirmation.type === 'TRAINING') {
        const { TrainingDelivery } = require('../models');
        relatedData = await TrainingDelivery.findByPk(confirmation.documentId, {
          include: [
            { model: Training, as: 'training' },
            {
              model: User,
              as: 'registeredByUser',
              attributes: ['id', 'name', 'email']
            }
          ]
        });
      }

      // Processar geocodificação se necessário
      if (confirmation.status === 'confirmed' && confirmation.geocodingStatus === 'pending') {
        console.log(`🗺️ Processando geocodificação para confirmação ${confirmation.id}`);
        await geocodingService.processConfirmationGeocoding(confirmation.id);
        // Recarregar confirmação com dados atualizados
        await confirmation.reload();
      }

      // Extrair coordenadas para gerar URL do mapa
      const coordinates = geocodingService.extractCoordinates(confirmation.confirmationData);
      const mapsUrl = coordinates ?
        geocodingService.generateMapsUrl(coordinates.latitude, coordinates.longitude) : null;

      return {
        success: true,
        data: {
          id: confirmation.id,
          verificationCode: confirmation.status === 'confirmed' ?
            this.generateVerificationCode(confirmation.type, confirmation.confirmedAt, confirmation.token) :
            null,
          type: confirmation.type,
          status: confirmation.status,
          whatsappNumber: confirmation.whatsappNumber,
          createdAt: confirmation.createdAt,
          confirmedAt: confirmation.confirmedAt,
          expiresAt: confirmation.expiresAt,
          employee: confirmation.Employee,
          equipment: relatedData?.Equipment || null, // Incluir informações do EPI
          deliveryType: relatedData?.deliveryType || null, // Incluir tipo de operação
          registeredBy: relatedData?.registeredByUser?.name || null, // Usuário que registrou
          relatedData,
          metadata: confirmation.metadata,
          // Dados de auditoria essenciais
          ipAddress: confirmation.ipAddress,
          userAgent: confirmation.userAgent,
          confirmationData: confirmation.confirmationData,
          // Dados de geocodificação
          geocodedAddress: confirmation.geocodedAddress,
          geocodingStatus: confirmation.geocodingStatus,
          geocodingDate: confirmation.geocodingDate,
          coordinates: coordinates,
          mapsUrl: mapsUrl,
          source: 'digital_confirmation'
        }
      };

    } catch (error) {
      console.error('❌ Erro ao buscar confirmação por código:', error);
      throw error;
    }
  }

  /**
   * Buscar confirmação de ficha de um colaborador
   */
  async getFichaConfirmationByEmployee(employeeId) {
    try {
      console.log(`🔍 Buscando confirmação de ficha para funcionário: ${employeeId}`);

      // 🎯 CORREÇÃO: Buscar código diretamente do Employee
      const employee = await Employee.findByPk(employeeId, {
        attributes: ['id', 'name', 'fichaConfirmationCode'],
        include: [
          { model: Company },
          { model: Unit, as: 'unit' }
        ]
      });

      if (!employee) {
        return {
          found: false,
          confirmation: null
        };
      }

      // Se tem código de confirmação, significa que foi confirmado
      if (employee.fichaConfirmationCode) {
        console.log(`✅ Código de confirmação encontrado no Employee: ${employee.fichaConfirmationCode}`);
        return {
          found: true,
          confirmation: {
            id: `employee-${employee.id}`,
            status: 'confirmed',
            createdAt: null, // Não temos essa info no Employee
            confirmedAt: null, // Não temos essa info no Employee
            expiresAt: null,
            confirmationCode: employee.fichaConfirmationCode,
            metadata: null,
            confirmationData: null
          }
        };
      }

      // Se não tem código, buscar na tabela de confirmações para ver se há pendente
      const confirmation = await DigitalConfirmation.findOne({
        where: {
          employeeId,
          type: 'FICHA'
        },
        order: [['createdAt', 'DESC']] // Pegar a mais recente
      });

      if (!confirmation) {
        console.log(`❌ Nenhuma confirmação de ficha encontrada para funcionário: ${employeeId}`);
        return {
          found: false,
          confirmation: null
        };
      }

      console.log(`📋 Confirmação pendente encontrada: ${confirmation.status}`);
      return {
        found: true,
        confirmation: {
          id: confirmation.id,
          status: confirmation.status,
          createdAt: confirmation.createdAt,
          confirmedAt: confirmation.confirmedAt,
          expiresAt: confirmation.expiresAt,
          confirmationCode: null, // Não confirmado ainda
          metadata: confirmation.metadata,
          confirmationData: confirmation.confirmationData
        }
      };

    } catch (error) {
      console.error('❌ Erro ao buscar confirmação de ficha:', error);
      throw error;
    }
  }
}

module.exports = new ConfirmationService();
