const axios = require('axios');

class WhatsAppService {
  constructor() {
    this.baseURL = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
    this.apiKey = process.env.EVOLUTION_API_KEY || 'SSESMT_WHATSAPP_2025_SECURE_KEY';
    this.instanceName = process.env.EVOLUTION_INSTANCE_NAME || 'ssesmt-prod';
    this.isConfigured = true;

    // Log removido por segurança
    console.log('🌐 Base URL:', this.baseURL);
    console.log('📱 Instance Name:', this.instanceName);
    // Log removido por segurança - API key exposure;
  }

  /**
   * Verificar conexão com Evolution API
   */
  async checkConnection() {
    try {
      const response = await axios.get(`${this.baseURL}/instance/fetchInstances`, {
        headers: {
          'apikey': this.apiKey
        },
        timeout: 5000
      });

      return response.status === 200;
    } catch (error) {
      console.error('❌ Erro na conexão com Evolution API:', error.message);
      return false;
    }
  }

  /**
   * Verificar status da instância
   */
  async getInstanceStatus(instanceName = null) {
    try {
      const instance = instanceName || this.instanceName;
      // Debug log removido por segurança;

      const headers = { 'apikey': this.apiKey };

      // Verificar se a instância existe
      try {
        const fetchUrl = `${this.baseURL}/instance/fetchInstances`;
        // Log removido por segurança
        const fetchResponse = await axios.get(fetchUrl, { headers, timeout: 10000 });
        const instances = fetchResponse.data;

        // Log removido por segurança
        // Log removido por segurança
        // Log removido por segurança
        console.log('📋 [EVOLUTION API] É array:', Array.isArray(instances));
        console.log('📋 [EVOLUTION API] Quantidade de instâncias:', Array.isArray(instances) ? instances.length : 'N/A');
        console.log('📋 [EVOLUTION API] Dados completos:', JSON.stringify(instances, null, 2));

        // Procurar nossa instância (estrutura correta identificada)
        let ourInstance = null;

        if (Array.isArray(instances)) {
          // Estrutura correta da Evolution API: inst.name e inst.connectionStatus
          ourInstance = instances.find(inst => inst.name === instance);

          // Debug log removido por segurança;
          console.log('🔍 [EVOLUTION API] Instâncias disponíveis:');
          instances.forEach((inst, index) => {
            console.log(`   ${index + 1}. Nome: ${inst.name}`);
            console.log(`      Status: ${inst.connectionStatus}`);
            console.log(`      ID: ${inst.id}`);
            console.log(`      Número: ${inst.number}`);
          });
        }

        if (!ourInstance) {
          // Log removido por segurança
          // Log removido por segurança
          return {
            status: 'disconnected',
            state: 'disconnected',
            instanceName: instance,
            qrCode: null,
            isConfigured: this.isConfigured,
            error: 'Instância não encontrada',
            availableInstances: Array.isArray(instances) ? instances.map(inst => ({
              name: inst.name,
              status: inst.connectionStatus,
              id: inst.id
            })) : []
          };
        }

        console.log('📱 [EVOLUTION API] Instância encontrada:', JSON.stringify(ourInstance, null, 2));

        // Usar a estrutura correta: connectionStatus ao invés de state
        const connectionStatus = ourInstance.connectionStatus || 'close';
        let status = 'disconnected';
        let qrCode = null;

        if (connectionStatus === 'open') {
          status = 'connected';
        } else if (connectionStatus === 'connecting') {
          status = 'connecting';
          // Tentar obter QR Code
          qrCode = await this.getQRCode(instance);
        } else if (connectionStatus === 'close') {
          status = 'disconnected';
        }

        const result = {
          status,
          state: connectionStatus, // Manter compatibilidade
          connectionStatus,
          instanceName: instance,
          instanceId: ourInstance.id,
          number: ourInstance.number,
          qrCode,
          isConfigured: this.isConfigured,
          instance: ourInstance // Incluir dados completos para debug
        };

        // Log removido por segurança
        return result;

      } catch (fetchError) {
        console.error('❌ [EVOLUTION API] Erro ao buscar instâncias:', fetchError.message);
        return {
          status: 'error',
          state: 'error',
          instanceName: instance,
          qrCode: null,
          isConfigured: false,
          error: fetchError.message
        };
      }

    } catch (error) {
      console.error('❌ [EVOLUTION API] Erro geral:', error);
      return {
        status: 'error',
        state: 'error',
        instanceName: instanceName || this.instanceName,
        qrCode: null,
        isConfigured: false,
        error: error.message
      };
    }
  }

  /**
   * Obter QR Code da instância (Evolution API v1.7.4)
   */
  async getQRCode(instanceName) {
    const instance = instanceName || this.instanceName;
    const headers = { 'apikey': this.apiKey };

    // Log removido por segurança
    try {
      // Para v1.7.4, usar o endpoint /instance/connect que retorna o QR Code
      const connectUrl = `${this.baseURL}/instance/connect/${instance}`;
      // Log removido por segurança
      const response = await axios.get(connectUrl, { headers, timeout: 10000 });

      // Log removido por segurança
      // Log removido por segurança - response data exposure;

      // Verificar campo base64 (formato correto da v1.7.4)
      if (response.data?.base64) {
        console.log('✅ [EVOLUTION API] QR Code encontrado no campo base64');
        return response.data.base64;
      }

      // Verificar outros campos possíveis
      if (response.data?.qrcode) {
        // Log removido por segurança
        return response.data.qrcode;
      }

      if (response.data?.qr) {
        console.log('✅ [EVOLUTION API] QR Code encontrado no campo qr');
        return response.data.qr;
      }

      if (response.data?.code) {
        // Log removido por segurança
        return response.data.code;
      }

      // Se for string direta
      if (typeof response.data === 'string' && response.data.includes('data:image')) {
        console.log('✅ [EVOLUTION API] QR Code encontrado como string direta');
        return response.data;
      }

      // Log removido por segurança
      // Log removido por segurança - response data exposure);
      return null;

    } catch (error) {
      console.error(`❌ [EVOLUTION API] Erro ao obter QR Code:`, error.message);
      return null;
    }
  }

  /**
   * Formatar número de telefone para WhatsApp
   */
  formatPhoneNumber(phone) {
    // Remover caracteres não numéricos
    let cleanPhone = phone.replace(/\D/g, '');

    // Se não começar com código do país, adicionar 55 (Brasil)
    if (!cleanPhone.startsWith('55')) {
      cleanPhone = '55' + cleanPhone;
    }

    // Evolution API espera apenas o número, sem @s.whatsapp.net
    return cleanPhone;
  }

  /**
   * Enviar mensagem de texto via WhatsApp
   */
  async sendTextMessage({ phone, message }) {
    try {
      const formattedPhone = this.formatPhoneNumber(phone);

      // Verificar status da instância antes de enviar
      console.log('🔍 [EVOLUTION API] Verificando status da instância antes do envio...');
      const instanceStatus = await this.getInstanceStatus();

      if (instanceStatus.status !== 'connected' || instanceStatus.state !== 'open') {
        console.warn('⚠️ [EVOLUTION API] Instância não conectada. Status:', instanceStatus.status);

        // Tentar reconectar automaticamente
        console.log('🔄 [EVOLUTION API] Tentando reconectar instância...');
        const reconnectResult = await this.reconnectInstance();

        if (!reconnectResult.success) {
          return {
            success: false,
            error: `Instância WhatsApp não conectada. Status: ${instanceStatus.status}`,
            needsReconnection: true,
            instanceStatus: instanceStatus
          };
        }

        console.log('✅ [EVOLUTION API] Instância reconectada com sucesso');
      }

      console.log('✅ [EVOLUTION API] Enviando mensagem...');
      const url = `${this.baseURL}/message/sendText/${this.instanceName}`;
      const payload = {
        number: formattedPhone,
        text: message
      };
      const headers = {
        'Content-Type': 'application/json',
        'apikey': this.apiKey
      };

      console.log('📋 [EVOLUTION API] Payload:', JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, {
        headers,
        timeout: 15000 // 15 segundos de timeout
      });

      console.log('✅ [EVOLUTION API] Mensagem WhatsApp enviada com sucesso');

      return {
        success: true,
        messageId: response.data.key?.id,
        status: response.data.status,
        timestamp: response.data.messageTimestamp,
        sentAt: new Date()
      };
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WhatsApp:', error);

      // Verificar se é erro de conexão fechada
      if (error.response?.data?.response?.message === 'Connection Closed' ||
          error.response?.status === 500) {
        console.warn('🔄 [EVOLUTION API] Problema de conexão detectado. Implementando fallback...');

        // Log detalhado do erro para auditoria
        console.error('📊 [EVOLUTION API] Detalhes do erro de conexão:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          statusText: error.response?.statusText,
          responseData: error.response?.data,
          instanceName: this.instanceName,
          baseURL: this.baseURL,
          timestamp: new Date().toISOString()
        });

        return {
          success: false,
          error: 'WhatsApp temporariamente indisponível - Conexão perdida com Evolution API',
          errorType: 'CONNECTION_LOST',
          needsManualIntervention: true,
          fallbackMessage: 'O sistema detectou que a conexão WhatsApp foi perdida. Entre em contato com o administrador para reestabelecer a conexão.',
          technicalDetails: {
            evolutionApiStatus: 'Connection Closed',
            instanceName: this.instanceName,
            baseURL: this.baseURL,
            timestamp: new Date().toISOString(),
            errorDetails: {
              status: error.response?.status,
              message: error.response?.data?.response?.message,
              url: error.config?.url
            }
          },
          userFriendlyMessage: `❌ WhatsApp indisponível no momento.

📱 O colaborador não receberá a mensagem automaticamente.

🔧 Ação necessária:
1. Verifique a conexão WhatsApp no painel administrativo
2. Reenvie a mensagem manualmente quando a conexão for restaurada
3. Entre em contato com o suporte técnico se o problema persistir

⚠️ Este é um problema temporário da infraestrutura WhatsApp.`
        };
      }

      console.error('📋 Detalhes do erro:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        config: {
          url: error.config?.url,
          method: error.config?.method
        }
      });

      return {
        success: false,
        error: error.message,
        errorDetails: error.response?.data,
        sentAt: new Date(),
        needsReconnection: error.response?.data?.response?.message === 'Connection Closed'
      };
    }
  }

  /**
   * Enviar mensagem diretamente (sem verificação de status)
   */
  async sendTextMessageDirect({ phone, message }) {
    try {
      const formattedPhone = this.formatPhoneNumber(phone);
      const url = `${this.baseURL}/message/sendText/${this.instanceName}`;
      const payload = {
        number: formattedPhone,
        text: message
      };
      const headers = {
        'Content-Type': 'application/json',
        'apikey': this.apiKey
      };

      const response = await axios.post(url, payload, {
        headers,
        timeout: 15000
      });

      return {
        success: true,
        messageId: response.data.key?.id,
        status: response.data.status,
        timestamp: response.data.messageTimestamp,
        sentAt: new Date()
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        status: error.response?.status,
        data: error.response?.data
      };
    }
  }

  /**
   * Reconectar instância WhatsApp
   */
  async reconnectInstance() {
    try {
      console.log('🔄 [EVOLUTION API] Iniciando processo de reconexão...');

      // Primeiro, tentar conectar a instância existente
      const connectUrl = `${this.baseURL}/instance/connect/${this.instanceName}`;
      const headers = { 'apikey': this.apiKey };

      const response = await axios.post(connectUrl, {}, {
        headers,
        timeout: 10000
      });

      console.log('✅ [EVOLUTION API] Comando de reconexão enviado');

      // Aguardar alguns segundos para a conexão se estabelecer
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Verificar se a conexão foi estabelecida
      const status = await this.getInstanceStatus();

      if (status.status === 'connected' && status.state === 'open') {
        console.log('✅ [EVOLUTION API] Reconexão bem-sucedida');
        return { success: true, status: status };
      } else {
        console.warn('⚠️ [EVOLUTION API] Reconexão parcial. Status:', status.status);
        return { success: false, status: status, error: 'Reconexão não completada' };
      }

    } catch (error) {
      console.error('❌ [EVOLUTION API] Erro na reconexão:', error);
      return {
        success: false,
        error: error.message,
        needsManualIntervention: true
      };
    }
  }

  /**
   * Enviar confirmação de EPI via WhatsApp
   */
  async sendEpiConfirmation({
    employeePhone,
    employeeName,
    equipmentDescription,
    confirmationToken,
    companyName,
    unitName,
    deliveryType = 'entrega' // 'entrega' ou 'devolucao'
  }) {
    console.log(`🚀 [WHATSAPP SERVICE] === INICIANDO ENVIO DE CONFIRMAÇÃO EPI ===`);
    // Log removido por segurança - token exposure;

    const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/confirmacao/${confirmationToken}`;

    // Log de objeto removido por segurança
    // Definir título e ação baseado no tipo de movimentação
    const isEntrega = deliveryType === 'entrega';
    const titulo = isEntrega ?
      '🛡️ *CONFIRMAÇÃO DE ENTREGA DE EPI*' :
      '🛡️ *CONFIRMAÇÃO DE DEVOLUÇÃO DE EPI*';

    const acao = isEntrega ? 'recebimento' : 'devolução';
    const verboAcao = isEntrega ? 'confirmar o recebimento' : 'confirmar a devolução';

    console.log(`📋 [WHATSAPP SERVICE] Tipo de movimentação: ${deliveryType} (${isEntrega ? 'ENTREGA' : 'DEVOLUÇÃO'})`);

    const message = `${titulo}

Olá, *${employeeName}*!

Você recebeu este WhatsApp para ${verboAcao} do seguinte EPI:

📦 *EPI:* ${equipmentDescription}
🏢 *Empresa:* ${companyName}
${unitName ? `🏭 *Unidade:* ${unitName}\n` : ''}📅 *Data:* ${new Date().toLocaleDateString('pt-BR')}

⚠️ *Importante:* Esta confirmação é obrigatória para fins de compliance e segurança do trabalho.

Para ${verboAcao}, acesse o link abaixo:
${confirmationUrl}

🔒 *Segurança:* Este link é válido por 7 dias e é único para você. Não compartilhe com outras pessoas.
📋 *Confirmação:* Você precisará informar sua matrícula para validar a operação.

---
Este WhatsApp foi enviado automaticamente pelo sistema SSESMT.
Em caso de dúvidas, entre em contato com o setor de Segurança do Trabalho.`;

    console.log(`📝 [WHATSAPP SERVICE] Mensagem preparada (${message.length} caracteres)`);
    // Log removido por segurança
    const result = await this.sendTextMessage({
      phone: employeePhone,
      message
    });

    // Log removido por segurança
    return result;
  }

  /**
   * Enviar confirmação de treinamento via WhatsApp
   */
  async sendTrainingConfirmation({ 
    employeePhone, 
    employeeName, 
    trainingName, 
    confirmationToken, 
    companyName,
    unitName,
    trainingDate 
  }) {
    const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/confirmacao/${confirmationToken}`;
    
    const message = `📚 *CONFIRMAÇÃO DE PARTICIPAÇÃO EM TREINAMENTO*

Olá, *${employeeName}*!

Você recebeu este WhatsApp para confirmar sua participação no seguinte treinamento:

📚 *Treinamento:* ${trainingName}
🏢 *Empresa:* ${companyName}
${unitName ? `🏭 *Unidade:* ${unitName}\n` : ''}📅 *Data do Treinamento:* ${new Date(trainingDate).toLocaleDateString('pt-BR')}

⚠️ *Importante:* Esta confirmação é obrigatória para fins de compliance e segurança do trabalho.

Para confirmar sua participação, acesse o link abaixo:
${confirmationUrl}

🔒 *Segurança:* Este link é válido por 7 dias e é único para você. Não compartilhe com outras pessoas.
📋 *Confirmação:* Você precisará informar sua matrícula para validar a operação.

---
Este WhatsApp foi enviado automaticamente pelo sistema SSESMT.
Em caso de dúvidas, entre em contato com o setor de Segurança do Trabalho.`;

    return await this.sendTextMessage({
      phone: employeePhone,
      message
    });
  }

  /**
   * Enviar confirmação de criação de ficha de EPI via WhatsApp
   */
  async sendFichaConfirmation({
    employeePhone,
    employeeName,
    employeeMatricula,
    confirmationToken,
    companyName,
    unitName = null
  }) {
    console.log('📱 [WHATSAPP SERVICE] === ENVIANDO CONFIRMAÇÃO DE FICHA ===');
    // Log removido por segurança
    // Log removido por segurança
    // Log removido por segurança
    // Log removido por segurança - token exposure;
    // Log removido por segurança
    // Log de objeto removido por segurança
    console.log('🌐 [WHATSAPP SERVICE] Frontend URL:', process.env.FRONTEND_URL);

    const confirmationUrl = `${process.env.FRONTEND_URL || 'https://app.ssesmt.com.br'}/confirmacao/${confirmationToken}`;
    // Log de objeto removido por segurança
    const message = `📋 *CONFIRMAÇÃO DA CRIAÇÃO DA SUA FICHA DE EPI*

Prezado(a) *${employeeName}*,

Informamos que sua *Ficha de Equipamentos de Proteção Individual (EPI)* foi criada em conformidade com a *NR-6 do Ministério do Trabalho*.

👤 *Colaborador:* ${employeeName}
🆔 *Matrícula:* ${employeeMatricula}
🏢 *Empresa:* ${companyName}
${unitName ? `🏭 *Unidade:* ${unitName}\n` : ''}

Esta ficha registrará todos os EPIs que você receber, devolver e substituir durante sua permanência na empresa.

Acesse o link abaixo para receber as orientações necessárias e confirmar:
${confirmationUrl}

*Em caso de dúvidas, procure o Setor de Segurança do Trabalho.*

---
Este WhatsApp foi enviado automaticamente pelo sistema SSESMT.
Não responda este WhatsApp. Em caso de dúvidas, entre em contato com o setor responsável.`;

    console.log('💬 [WHATSAPP SERVICE] Mensagem completa:');
    console.log('📝 [WHATSAPP SERVICE] ===== INÍCIO DA MENSAGEM =====');
    console.log(message);
    console.log('📝 [WHATSAPP SERVICE] ===== FIM DA MENSAGEM =====');
    // Log removido por segurança
    const result = await this.sendTextMessage({
      phone: employeePhone,
      message
    });

    // Log removido por segurança
    return result;
  }

  /**
   * Testar configuração de WhatsApp
   */
  async testConfiguration(testPhone) {
    try {
      const result = await this.sendTextMessage({
        phone: testPhone,
        message: `✅ *Teste de WhatsApp SSESMT*

Se você recebeu esta mensagem, a configuração está funcionando corretamente!

*Data/Hora:* ${new Date().toLocaleString('pt-BR')}

---
Sistema SSESMT - Teste de Configuração`
      });

      return result;
    } catch (error) {
      console.error('❌ Erro no teste de WhatsApp:', error);
      throw error;
    }
  }

  /**
   * Conectar instância WhatsApp (Evolution API v1.7.4)
   */
  async connectInstance(instanceName = null) {
    try {
      const instance = instanceName || this.instanceName;
      // Log removido por segurança
      const headers = { 'apikey': this.apiKey };

      // Verificar se a instância já existe
      const fetchUrl = `${this.baseURL}/instance/fetchInstances`;
      let instanceExists = false;

      try {
        const fetchResponse = await axios.get(fetchUrl, { headers, timeout: 5000 });
        const instances = fetchResponse.data;
        instanceExists = instances.some(inst => inst.instance?.instanceName === instance);
        // Log removido por segurança
      } catch (error) {
        // Log removido por segurança
      }

      // Se a instância não existe, criar
      if (!instanceExists) {
        // Log removido por segurança
        const createUrl = `${this.baseURL}/instance/create`;
        const createPayload = {
          instanceName: instance,
          qrcode: true,
          integration: "WHATSAPP-BAILEYS"
        };

        try {
          const createResponse = await axios.post(createUrl, createPayload, {
            headers: {
              'Content-Type': 'application/json',
              'apikey': this.apiKey
            },
            timeout: 15000
          });
          // Log removido por segurança - response data exposure;
        } catch (createError) {
          console.error('❌ [EVOLUTION API] Erro ao criar instância:', createError.message);
          return {
            success: false,
            error: `Erro ao criar instância: ${createError.message}`
          };
        }
      }

      // Conectar a instância
      // Log removido por segurança
      const connectUrl = `${this.baseURL}/instance/connect/${instance}`;

      try {
        const connectResponse = await axios.get(connectUrl, { headers, timeout: 10000 });
        console.log('✅ [EVOLUTION API] Conexão iniciada');
        // Log removido por segurança - response data exposure;

        // Extrair QR Code da resposta
        let qrCode = null;
        if (connectResponse.data?.base64) {
          qrCode = connectResponse.data.base64;
          // Log removido por segurança
        }

        return {
          success: true,
          message: 'Instância conectando... QR Code gerado.',
          qrCode: qrCode,
          data: connectResponse.data
        };
      } catch (connectError) {
        console.error('❌ [EVOLUTION API] Erro ao conectar:', connectError.message);
        return {
          success: false,
          error: `Erro ao conectar: ${connectError.message}`
        };
      }

    } catch (error) {
      console.error('❌ [EVOLUTION API] Erro geral:', error);
      return {
        success: false,
        error: `Erro geral: ${error.message}`
      };
    }
  }

  /**
   * Desconectar instância WhatsApp
   */
  async disconnectInstance(instanceName = null) {
    try {
      const instance = instanceName || this.instanceName;
      // Log removido por segurança
      // Log removido por segurança
      const disconnectUrl = `${this.baseURL}/instance/logout/${instance}`;
      const headers = { 'apikey': this.apiKey };

      const response = await axios.delete(disconnectUrl, { headers, timeout: 10000 });
      // Log removido por segurança - response data exposure;

      return {
        success: true,
        message: 'Instância desconectada com sucesso',
        data: response.data
      };

    } catch (error) {
      console.error('❌ [EVOLUTION API] Erro ao desconectar instância:', error);
      return {
        success: false,
        error: `Erro ao desconectar: ${error.message}`
      };
    }
  }

  /**
   * Obter status do serviço
   */
  getStatus() {
    return {
      isConfigured: this.isConfigured,
      baseURL: this.baseURL,
      instanceName: this.instanceName,
      isDevelopment: this.isDevelopment,
      apiKey: this.apiKey ? this.apiKey.substring(0, 8) + '***' : null
    };
  }

  /**
   * Diagnóstico completo da Evolution API
   */
  async fullDiagnosis() {
    console.log('🔍 [DIAGNÓSTICO] === INICIANDO DIAGNÓSTICO COMPLETO ===');

    const diagnosis = {
      timestamp: new Date().toISOString(),
      configuration: {
        baseURL: this.baseURL,
        instanceName: this.instanceName,
        apiKey: this.apiKey ? this.apiKey.substring(0, 8) + '***' : null,
        isConfigured: this.isConfigured
      },
      tests: {}
    };

    // Teste 1: Conectividade básica
    console.log('🔍 [DIAGNÓSTICO] Teste 1: Conectividade básica...');
    try {
      const response = await axios.get(`${this.baseURL}/`, { timeout: 5000 });
      diagnosis.tests.connectivity = {
        success: true,
        status: response.status,
        message: 'Servidor Evolution API acessível'
      };
    } catch (error) {
      diagnosis.tests.connectivity = {
        success: false,
        error: error.message,
        message: 'Falha na conectividade com Evolution API'
      };
    }

    // Teste 2: Autenticação
    console.log('🔍 [DIAGNÓSTICO] Teste 2: Autenticação...');
    try {
      const response = await axios.get(`${this.baseURL}/instance/fetchInstances`, {
        headers: { 'apikey': this.apiKey },
        timeout: 10000
      });
      diagnosis.tests.authentication = {
        success: true,
        status: response.status,
        message: 'Autenticação válida',
        instancesCount: Array.isArray(response.data) ? response.data.length : 0
      };
    } catch (error) {
      diagnosis.tests.authentication = {
        success: false,
        error: error.message,
        status: error.response?.status,
        message: 'Falha na autenticação'
      };
    }

    // Teste 3: Status da instância específica
    console.log('🔍 [DIAGNÓSTICO] Teste 3: Status da instância...');
    try {
      const instanceStatus = await this.getInstanceStatus();
      diagnosis.tests.instanceStatus = {
        success: true,
        data: instanceStatus,
        message: `Instância ${this.instanceName} encontrada`
      };
    } catch (error) {
      diagnosis.tests.instanceStatus = {
        success: false,
        error: error.message,
        message: `Falha ao verificar instância ${this.instanceName}`
      };
    }

    // Teste 4: Estrutura da resposta
    console.log('🔍 [DIAGNÓSTICO] Teste 4: Estrutura da resposta...');
    try {
      const response = await axios.get(`${this.baseURL}/instance/fetchInstances`, {
        headers: { 'apikey': this.apiKey },
        timeout: 10000
      });

      diagnosis.tests.responseStructure = {
        success: true,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
        sampleStructure: Array.isArray(response.data) && response.data.length > 0 ?
          Object.keys(response.data[0]) : 'No instances found',
        message: 'Estrutura da resposta analisada'
      };
    } catch (error) {
      diagnosis.tests.responseStructure = {
        success: false,
        error: error.message,
        message: 'Falha ao analisar estrutura da resposta'
      };
    }

    console.log('🔍 [DIAGNÓSTICO] === DIAGNÓSTICO COMPLETO FINALIZADO ===');
    return diagnosis;
  }

  /**
   * Testar fluxo completo de criação de colaborador
   */
  async testEmployeeCreationFlow(employeeData = null) {
    console.log('🧪 [TESTE FLUXO] === INICIANDO TESTE DE FLUXO COMPLETO ===');

    const testData = employeeData || {
      name: 'Ana Luiza Lima',
      matricula: '1985',
      phone: '85991913656'
    };

    const testResult = {
      timestamp: new Date().toISOString(),
      employeeData: testData,
      steps: {}
    };

    // Passo 1: Verificar status da instância
    console.log('🧪 [TESTE FLUXO] Passo 1: Verificando status da instância...');
    try {
      const instanceStatus = await this.getInstanceStatus();
      testResult.steps.instanceCheck = {
        success: true,
        status: instanceStatus.status,
        state: instanceStatus.state,
        message: `Instância ${instanceStatus.status}`
      };
    } catch (error) {
      testResult.steps.instanceCheck = {
        success: false,
        error: error.message,
        message: 'Falha ao verificar instância'
      };
    }

    // Passo 2: Formatar número de telefone
    // Log removido por segurança
    try {
      const formattedPhone = this.formatPhoneNumber(testData.phone);
      testResult.steps.phoneFormatting = {
        success: true,
        original: testData.phone,
        formatted: formattedPhone,
        message: 'Número formatado com sucesso'
      };
    } catch (error) {
      testResult.steps.phoneFormatting = {
        success: false,
        error: error.message,
        message: 'Falha na formatação do número'
      };
    }

    // Passo 3: Simular envio de mensagem (sem enviar realmente)
    console.log('🧪 [TESTE FLUXO] Passo 3: Simulando envio de mensagem...');
    const testMessage = `📋 *TESTE - CONFIRMAÇÃO DA CRIAÇÃO DA SUA FICHA DE EPI*

Prezado(a) *${testData.name}*,

Este é um teste do sistema SSESMT.

👤 *Colaborador:* ${testData.name}
🆔 *Matrícula:* ${testData.matricula}

---
Este é um teste automatizado do sistema SSESMT.`;

    testResult.steps.messageSimulation = {
      success: true,
      message: testMessage,
      messageLength: testMessage.length,
      url: `${this.baseURL}/message/sendText/${this.instanceName}`,
      payload: {
        number: this.formatPhoneNumber(testData.phone),
        textMessage: { text: testMessage }
      }
    };

    console.log('🧪 [TESTE FLUXO] === TESTE DE FLUXO COMPLETO FINALIZADO ===');
    return testResult;
  }
}

module.exports = new WhatsAppService();
