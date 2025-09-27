const axios = require('axios');

class WhatsAppService {
  constructor() {
    this.baseURL = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
    this.apiKey = process.env.EVOLUTION_API_KEY || 'SSESMT_WHATSAPP_2025_SECURE_KEY';
    this.instanceName = process.env.EVOLUTION_INSTANCE_NAME || 'ssesmt-prod';
    this.isConfigured = true;

    console.log('📱 WhatsApp Service inicializado - Evolution API v1.7.4');
    console.log('🌐 Base URL:', this.baseURL);
    console.log('📱 Instance Name:', this.instanceName);
    console.log('🔑 API Key:', this.apiKey ? 'CONFIGURADA' : 'NÃO CONFIGURADA');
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
      console.log(`📱 Enviando WhatsApp para: ${formattedPhone}`);

      const url = `${this.baseURL}/message/sendText/${this.instanceName}`;
      const payload = {
        number: formattedPhone,
        text: message
      };
      const headers = {
        'Content-Type': 'application/json',
        'apikey': this.apiKey
      };

      console.log('📡 [EVOLUTION API] === ENVIANDO MENSAGEM ===');
      console.log('🌐 [EVOLUTION API] URL:', url);
      console.log('📋 [EVOLUTION API] Payload:', JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, {
        headers,
        timeout: 15000 // 15 segundos de timeout
      });

      console.log('✅ [EVOLUTION API] Mensagem WhatsApp enviada com sucesso');
      console.log('📊 [EVOLUTION API] Response Status:', response.status);
      
      return {
        success: true,
        messageId: response.data.key?.id,
        status: response.data.status,
        timestamp: response.data.messageTimestamp,
        sentAt: new Date()
      };
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WhatsApp:', error);

      return {
        success: false,
        error: error.message,
        errorDetails: error.response?.data,
        sentAt: new Date()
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
    deliveryType = 'entrega'
  }) {
    console.log(`🚀 [WHATSAPP SERVICE] === INICIANDO ENVIO DE CONFIRMAÇÃO EPI ===`);

    const confirmationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/confirmacao/${confirmationToken}`;

    const isEntrega = deliveryType === 'entrega';
    const titulo = isEntrega ?
      '🛡️ *CONFIRMAÇÃO DE ENTREGA DE EPI*' :
      '🛡️ *CONFIRMAÇÃO DE DEVOLUÇÃO DE EPI*';

    const acao = isEntrega ? 'recebimento' : 'devolução';
    const verboAcao = isEntrega ? 'confirmar o recebimento' : 'confirmar a devolução';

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

    const result = await this.sendTextMessage({
      phone: employeePhone,
      message
    });

    console.log(`📥 [WHATSAPP SERVICE] Resultado do envio:`, {
      success: result.success,
      error: result.error,
      messageId: result.messageId
    });

    return result;
  }

  /**
   * Enviar confirmação de ficha de EPI via WhatsApp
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

    const confirmationUrl = `${process.env.FRONTEND_URL || 'https://app.ssesmt.com.br'}/confirmacao/${confirmationToken}`;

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

    const result = await this.sendTextMessage({
      phone: employeePhone,
      message
    });

    console.log('📱 [WHATSAPP SERVICE] Resultado final do envio:', result);
    return result;
  }

  /**
   * Obter status do serviço
   */
  getStatus() {
    return {
      isConfigured: this.isConfigured,
      baseURL: this.baseURL,
      instanceName: this.instanceName,
      apiKey: this.apiKey ? this.apiKey.substring(0, 8) + '***' : null
    };
  }
}

module.exports = new WhatsAppService();
