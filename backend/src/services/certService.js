/**
 * Serviço de Gerenciamento de Certificados PKCS#12
 * Responsável por carregar e gerenciar certificados e-CNPJ A1
 */

const fs = require('fs');
const path = require('path');
const forge = require('node-forge');

class CertService {
  constructor() {
    this.certificate = null;
    this.privateKey = null;
    this.certificateInfo = null;
  }

  /**
   * Carrega certificado de desenvolvimento
   * @returns {Object} Certificado e chave privada
   */
  async loadDevCertificate() {
    try {
      console.log('🔐 Carregando certificado de desenvolvimento...');
      
      const certPath = process.env.CERTIFICATE_PATH_DEV || './certificates/dev-certificate.pfx';
      const certPassword = process.env.CERTIFICATE_PASSWORD_DEV || 'ssesmt123dev';
      
      // Verificar se o arquivo existe
      if (!fs.existsSync(certPath)) {
        throw new Error(`Certificado não encontrado: ${certPath}`);
      }
      
      // Ler arquivo PFX
      const pfxBuffer = fs.readFileSync(certPath);
      
      // Converter para PKCS#12
      const p12Asn1 = forge.asn1.fromDer(pfxBuffer.toString('binary'));
      const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, certPassword);
      
      // Extrair certificado e chave privada
      const bags = p12.getBags({ bagType: forge.pki.oids.certBag });
      const certBag = bags[forge.pki.oids.certBag][0];
      
      const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
      const keyBag = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag][0];
      
      this.certificate = certBag.cert;
      this.privateKey = keyBag.key;
      
      // Extrair informações do certificado
      this.certificateInfo = this.extractCertificateInfo(this.certificate);
      
      console.log('✅ Certificado carregado com sucesso');
      console.log('📋 Informações do certificado:', {
        subject: this.certificateInfo.subject,
        issuer: this.certificateInfo.issuer,
        validFrom: this.certificateInfo.validFrom,
        validTo: this.certificateInfo.validTo
      });
      
      return {
        certificate: this.certificate,
        privateKey: this.privateKey,
        info: this.certificateInfo
      };
      
    } catch (error) {
      console.error('❌ Erro ao carregar certificado:', error.message);
      throw error;
    }
  }

  /**
   * Carrega certificado de produção
   * @returns {Object} Certificado e chave privada
   */
  async loadProductionCertificate() {
    try {
      console.log('🔐 Carregando certificado de produção...');
      
      const certPath = process.env.PFX_PATH;
      const certPassword = process.env.PFX_PASSWORD;
      
      if (!certPath || !certPassword) {
        throw new Error('Variáveis PFX_PATH e PFX_PASSWORD não configuradas');
      }
      
      // Verificar se o arquivo existe
      if (!fs.existsSync(certPath)) {
        throw new Error(`Certificado não encontrado: ${certPath}`);
      }
      
      // Ler arquivo PFX
      const pfxBuffer = fs.readFileSync(certPath);
      
      // Converter para PKCS#12
      const p12Asn1 = forge.asn1.fromDer(pfxBuffer.toString('binary'));
      const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, certPassword);
      
      // Extrair certificado e chave privada
      const bags = p12.getBags({ bagType: forge.pki.oids.certBag });
      const certBag = bags[forge.pki.oids.certBag][0];
      
      const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
      const keyBag = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag][0];
      
      this.certificate = certBag.cert;
      this.privateKey = keyBag.key;
      
      // Extrair informações do certificado
      this.certificateInfo = this.extractCertificateInfo(this.certificate);
      
      console.log('✅ Certificado de produção carregado com sucesso');
      
      return {
        certificate: this.certificate,
        privateKey: this.privateKey,
        info: this.certificateInfo
      };
      
    } catch (error) {
      console.error('❌ Erro ao carregar certificado de produção:', error.message);
      throw error;
    }
  }

  /**
   * Carrega certificado automaticamente (dev ou produção)
   * @returns {Object} Certificado e chave privada
   */
  async loadCertificate() {
    const isProduction = process.env.NODE_ENV === 'production';
    
    if (isProduction) {
      return await this.loadProductionCertificate();
    } else {
      return await this.loadDevCertificate();
    }
  }

  /**
   * Extrai informações do certificado
   * @param {Object} certificate - Certificado forge
   * @returns {Object} Informações do certificado
   */
  extractCertificateInfo(certificate) {
    try {
      const subject = certificate.subject.attributes.reduce((acc, attr) => {
        acc[attr.shortName || attr.name] = attr.value;
        return acc;
      }, {});
      
      const issuer = certificate.issuer.attributes.reduce((acc, attr) => {
        acc[attr.shortName || attr.name] = attr.value;
        return acc;
      }, {});
      
      return {
        subject: subject,
        issuer: issuer,
        serialNumber: certificate.serialNumber,
        validFrom: certificate.validity.notBefore,
        validTo: certificate.validity.notAfter,
        fingerprint: forge.md.sha1.create().update(forge.asn1.toDer(forge.pki.certificateToAsn1(certificate)).getBytes()).digest().toHex()
      };
    } catch (error) {
      console.error('❌ Erro ao extrair informações do certificado:', error);
      return {};
    }
  }

  /**
   * Converte certificado para PEM
   * @returns {string} Certificado em formato PEM
   */
  getCertificatePem() {
    if (!this.certificate) {
      throw new Error('Certificado não carregado');
    }
    
    return forge.pki.certificateToPem(this.certificate);
  }

  /**
   * Converte chave privada para PEM
   * @returns {string} Chave privada em formato PEM
   */
  getPrivateKeyPem() {
    if (!this.privateKey) {
      throw new Error('Chave privada não carregada');
    }
    
    return forge.pki.privateKeyToPem(this.privateKey);
  }

  /**
   * Valida se o certificado está válido
   * @returns {boolean} True se válido
   */
  isValid() {
    if (!this.certificate) {
      return false;
    }
    
    const now = new Date();
    return now >= this.certificate.validity.notBefore && now <= this.certificate.validity.notAfter;
  }

  /**
   * Limpa certificado da memória
   */
  clearCertificate() {
    this.certificate = null;
    this.privateKey = null;
    this.certificateInfo = null;
    console.log('🧹 Certificado removido da memória');
  }

  /**
   * Obtém informações do certificado carregado
   * @returns {Object} Informações do certificado
   */
  getCertificateInfo() {
    return this.certificateInfo;
  }

  /**
   * Obtém informações específicas para declaração de integridade
   * @returns {Object} Dados para declaração no PDF
   */
  getSignatureDeclarationInfo() {
    if (!this.certificateInfo) {
      // Retornar dados mock para desenvolvimento
      return {
        companyName: 'SSESMT Desenvolvimento Ltda',
        cnpj: '01.741.852/0001-96',
        certificateType: 'e-CNPJ A1 (DESENVOLVIMENTO)',
        issuedBy: 'Autoridade Certificadora de Desenvolvimento'
      };
    }

    try {
      const subject = this.certificateInfo.subject;

      // Extrair CNPJ do subject (pode estar em CN ou O)
      let cnpj = subject.CN || subject.O || 'CNPJ não identificado';

      // Tentar extrair CNPJ usando regex
      const cnpjMatch = cnpj.match(/(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/);
      if (cnpjMatch) {
        cnpj = cnpjMatch[1];
        // Formatar CNPJ
        cnpj = cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
      }

      return {
        companyName: subject.CN || subject.O || 'Empresa não identificada',
        cnpj: cnpj,
        certificateType: 'e-CNPJ A1 (ICP-Brasil)',
        issuedBy: this.certificateInfo.issuer.CN || 'Autoridade Certificadora'
      };
    } catch (error) {
      console.error('❌ Erro ao extrair informações para declaração:', error);
      // Fallback para dados mock
      return {
        companyName: 'SSESMT Sistema',
        cnpj: '01.741.852/0001-96',
        certificateType: 'e-CNPJ A1',
        issuedBy: 'Autoridade Certificadora'
      };
    }
  }
}

module.exports = new CertService();
