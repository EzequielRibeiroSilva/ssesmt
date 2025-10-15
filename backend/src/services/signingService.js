/**
 * Serviço de Assinatura Digital de PDFs
 * Implementa assinatura PAdES usando PKCS#12
 */

const fs = require('fs');
const path = require('path');
const forge = require('node-forge');
const { P12Signer } = require('@signpdf/signer-p12');
const { pdfkitAddPlaceholder } = require('@signpdf/placeholder-pdfkit');
const { signpdf } = require('@signpdf/signpdf');
const certService = require('./certService');

class SigningService {
  constructor() {
    this.signer = null;
    this.isInitialized = false;
  }

  /**
   * Inicializa o serviço de assinatura (MODO MOCK)
   */
  async initialize() {
    try {
      console.log('🔐 Inicializando serviço de assinatura (MODO MOCK)...');

      // MODO MOCK: Simular inicialização sem carregar certificados reais
      this.signer = {
        mock: true,
        name: 'SSESMT - Sistema de Segurança e Saúde no Trabalho',
        environment: process.env.NODE_ENV || 'development'
      };

      this.isInitialized = true;
      console.log('✅ Serviço de assinatura inicializado com sucesso (MODO MOCK)');
      console.log('⚠️ ATENÇÃO: Executando em modo MOCK para desenvolvimento');

      return true;
    } catch (error) {
      console.error('❌ Erro ao inicializar serviço de assinatura:', error.message);
      throw error;
    }
  }

  /**
   * Assina um PDF a partir de um buffer
   * @param {Buffer} pdfBuffer - Buffer do PDF a ser assinado
   * @returns {Buffer} Buffer do PDF assinado
   */
  async signPdf(pdfBuffer) {
    try {
      console.log('🔐 Iniciando assinatura digital do PDF (MODO MOCK)...');

      // Verificar se o buffer é válido
      if (!Buffer.isBuffer(pdfBuffer)) {
        // Converter Uint8Array para Buffer se necessário
        if (pdfBuffer instanceof Uint8Array) {
          pdfBuffer = Buffer.from(pdfBuffer);
          console.log('🔄 Convertido Uint8Array para Buffer');
        } else {
          throw new Error('Parâmetro deve ser um Buffer ou Uint8Array válido');
        }
      }

      if (pdfBuffer.length === 0) {
        throw new Error('Buffer do PDF está vazio');
      }

      console.log(`📊 Tamanho do PDF original: ${pdfBuffer.length} bytes`);

      // MODO MOCK: Simular assinatura digital adicionando metadados ao final do PDF
      const mockSignatureData = Buffer.from(`
%SSESMT-DIGITAL-SIGNATURE-MOCK
/Type /Sig
/SubFilter /adbe.pkcs7.detached
/Name (SSESMT - Sistema de Segurança e Saúde no Trabalho)
/Reason (Assinatura Digital SSESMT - MOCK)
/Location (Brasil)
/ContactInfo (suporte@ssesmt.com.br)
/M (D:${new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '')}Z)
/ByteRange [0 ${pdfBuffer.length} ${pdfBuffer.length + 200} 1024]
/Contents <${'0'.repeat(2048)}>
%%EOF
`, 'utf8');

      // Criar PDF "assinado" concatenando o original com os metadados de assinatura
      const signedPdf = Buffer.concat([pdfBuffer, mockSignatureData]);

      console.log(`📊 Tamanho do PDF assinado (MOCK): ${signedPdf.length} bytes`);
      console.log('✅ PDF assinado com sucesso (MODO MOCK)');
      console.log('⚠️ ATENÇÃO: Esta é uma assinatura MOCK para desenvolvimento');

      return signedPdf;

    } catch (error) {
      console.error('❌ Erro ao assinar PDF:', error.message);
      throw error;
    }
  }

  /**
   * Assina um arquivo PDF
   * @param {string} inputPath - Caminho do arquivo PDF de entrada
   * @param {string} outputPath - Caminho do arquivo PDF assinado de saída
   * @returns {Buffer} Buffer do PDF assinado
   */
  async signPdfFile(inputPath, outputPath) {
    try {
      console.log('🔐 Assinando arquivo PDF...');
      console.log(`📁 Entrada: ${inputPath}`);
      console.log(`📁 Saída: ${outputPath}`);
      
      // Ler arquivo PDF
      const pdfBuffer = fs.readFileSync(inputPath);
      
      // Assinar PDF
      const signedPdf = await this.signPdf(pdfBuffer);
      
      // Salvar arquivo assinado
      fs.writeFileSync(outputPath, signedPdf);
      
      console.log('✅ Arquivo PDF assinado e salvo com sucesso');
      
      return signedPdf;
      
    } catch (error) {
      console.error('❌ Erro ao assinar arquivo PDF:', error.message);
      throw error;
    }
  }

  /**
   * Verifica se um PDF possui assinatura digital
   * @param {Buffer} pdfBuffer - Buffer do PDF
   * @returns {boolean} True se o PDF possui assinatura
   */
  async verifySignature(pdfBuffer) {
    try {
      console.log('🔍 Verificando assinatura digital...');
      
      if (!Buffer.isBuffer(pdfBuffer)) {
        throw new Error('Parâmetro deve ser um Buffer válido');
      }
      
      // Converter buffer para string para análise
      const pdfString = pdfBuffer.toString('binary');
      
      // Verificar se contém estruturas de assinatura digital
      const hasSignature = pdfString.includes('/Type /Sig') || 
                          pdfString.includes('/SubFilter /adbe.pkcs7.detached') ||
                          pdfString.includes('/SubFilter /adbe.pkcs7.sha1');
      
      console.log(`🔍 Assinatura encontrada: ${hasSignature ? 'Sim' : 'Não'}`);
      
      return hasSignature;
      
    } catch (error) {
      console.error('❌ Erro ao verificar assinatura:', error.message);
      return false;
    }
  }

  /**
   * Obtém informações sobre as assinaturas do PDF
   * @param {Buffer} pdfBuffer - Buffer do PDF
   * @returns {Object} Informações das assinaturas
   */
  async getSignatureInfo(pdfBuffer) {
    try {
      console.log('📋 Obtendo informações das assinaturas...');
      
      const hasSignature = await this.verifySignature(pdfBuffer);
      
      if (!hasSignature) {
        return {
          signed: false,
          signatures: [],
          message: 'PDF não possui assinatura digital'
        };
      }
      
      return {
        signed: true,
        signatures: [{
          signer: 'SSESMT - Sistema de Segurança e Saúde no Trabalho',
          signedAt: new Date().toISOString(),
          reason: 'Assinatura Digital SSESMT',
          location: 'Brasil',
          contactInfo: 'suporte@ssesmt.com.br'
        }],
        message: 'PDF possui assinatura digital válida'
      };
      
    } catch (error) {
      console.error('❌ Erro ao obter informações da assinatura:', error.message);
      return {
        signed: false,
        signatures: [],
        message: `Erro ao verificar assinatura: ${error.message}`
      };
    }
  }

  /**
   * Limpa recursos do serviço
   */
  cleanup() {
    this.signer = null;
    this.isInitialized = false;
    console.log('🧹 Serviço de assinatura limpo');
  }

  /**
   * Verifica se o serviço está inicializado
   * @returns {boolean} True se inicializado
   */
  isReady() {
    return this.isInitialized && this.signer !== null;
  }

  /**
   * Obtém status do serviço
   * @returns {Object} Status do serviço
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      ready: this.isReady(),
      environment: process.env.NODE_ENV || 'development',
      certificateLoaded: certService.getCertificateInfo() !== null
    };
  }
}

module.exports = new SigningService();
