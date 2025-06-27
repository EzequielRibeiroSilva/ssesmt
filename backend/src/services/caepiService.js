const ftp = require('basic-ftp');
const fs = require('fs');
const path = require('path');
const yauzl = require('yauzl');
const csv = require('csv-parser');
const axios = require('axios');
const { CaepiCertificado } = require('../models');
const logger = require('../utils/logger');

class CaepiService {
  constructor() {
    this.ftpUrl = 'ftp.mtps.gov.br';
    this.ftpPath = '/portal/fiscalizacao/seguranca-e-saude-no-trabalho/caepi/tgg_export_caepi.zip';
    this.fallbackUrls = [
      'https://dados.gov.br/dados/conjuntos-dados/cadastro-de-equipamento-de-protecao-individual',
      'https://dadosabertos.mte.gov.br/portal/pages/caepi'
    ];
    this.tempDir = path.join(__dirname, '../../temp/caepi');
    this.zipFile = path.join(this.tempDir, 'caepi_data.zip');
    this.extractDir = path.join(this.tempDir, 'extracted');
    this.maxRetries = 3;
    this.retryDelay = 5000; // 5 segundos
  }

  /**
   * Inicializa os diretórios temporários
   */
  async initTempDirectories() {
    try {
      if (!fs.existsSync(this.tempDir)) {
        fs.mkdirSync(this.tempDir, { recursive: true });
      }
      if (!fs.existsSync(this.extractDir)) {
        fs.mkdirSync(this.extractDir, { recursive: true });
      }
      logger.info('Diretórios temporários inicializados');
    } catch (error) {
      logger.error('Erro ao criar diretórios temporários:', error);
      throw error;
    }
  }

  /**
   * Limpa os arquivos temporários
   */
  async cleanupTempFiles() {
    try {
      if (fs.existsSync(this.zipFile)) {
        fs.unlinkSync(this.zipFile);
      }
      if (fs.existsSync(this.extractDir)) {
        fs.rmSync(this.extractDir, { recursive: true, force: true });
      }
      logger.info('Arquivos temporários limpos');
    } catch (error) {
      logger.warn('Erro ao limpar arquivos temporários:', error);
    }
  }

  /**
   * Baixa o arquivo ZIP do FTP do Ministério do Trabalho
   */
  async downloadFromFTP() {
    const client = new ftp.Client();
    client.ftp.verbose = false;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        logger.info(`Tentativa ${attempt}/${this.maxRetries} - Conectando ao FTP do Ministério do Trabalho...`);

        await client.access({
          host: this.ftpUrl,
          user: 'anonymous',
          password: 'anonymous@example.com',
          secure: false,
          timeout: 30000 // 30 segundos timeout
        });

        logger.info('Baixando arquivo CAEPI...');
        await client.downloadTo(this.zipFile, this.ftpPath);

        logger.info('Download do FTP concluído com sucesso');
        return { success: true, source: 'FTP' };
      } catch (error) {
        logger.warn(`Tentativa ${attempt} falhou:`, error.message);

        if (attempt < this.maxRetries) {
          logger.info(`Aguardando ${this.retryDelay/1000}s antes da próxima tentativa...`);
          await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        }
      } finally {
        client.close();
      }
    }

    logger.error('Todas as tentativas de download do FTP falharam');
    return { success: false, source: 'FTP' };
  }

  /**
   * Tenta baixar de fontes alternativas (fallback)
   */
  async downloadFromFallback() {
    logger.info('Tentando fontes alternativas...');

    for (const fallbackUrl of this.fallbackUrls) {
      try {
        logger.info(`Tentando baixar de: ${fallbackUrl}`);

        // Primeiro, tentar encontrar o link direto do arquivo
        const directUrl = await this.findDirectDownloadUrl(fallbackUrl);

        if (directUrl) {
          const success = await this.downloadFromUrl(directUrl);
          if (success) {
            return { success: true, source: 'Fallback', url: fallbackUrl };
          }
        }
      } catch (error) {
        logger.warn(`Erro ao tentar fallback ${fallbackUrl}:`, error.message);
      }
    }

    logger.error('Todas as fontes alternativas falharam');
    return { success: false, source: 'Fallback' };
  }

  /**
   * Encontra URL de download direto em páginas de dados abertos
   */
  async findDirectDownloadUrl(pageUrl) {
    try {
      const response = await axios.get(pageUrl, {
        timeout: 30000,
        headers: {
          'User-Agent': 'SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)'
        }
      });

      const html = response.data;

      // Procurar por links que contenham padrões conhecidos
      const patterns = [
        /href="([^"]*caepi[^"]*\.zip)"/gi,
        /href="([^"]*tgg_export_caepi[^"]*\.zip)"/gi,
        /href="([^"]*equipamento[^"]*protecao[^"]*\.zip)"/gi
      ];

      for (const pattern of patterns) {
        const matches = html.matchAll(pattern);
        for (const match of matches) {
          let url = match[1];

          // Converter URL relativa para absoluta se necessário
          if (url.startsWith('/')) {
            const baseUrl = new URL(pageUrl);
            url = `${baseUrl.protocol}//${baseUrl.host}${url}`;
          } else if (!url.startsWith('http')) {
            url = `${pageUrl}/${url}`;
          }

          logger.info(`URL de download encontrada: ${url}`);
          return url;
        }
      }

      return null;
    } catch (error) {
      logger.warn('Erro ao analisar página de fallback:', error.message);
      return null;
    }
  }

  /**
   * Baixa arquivo de uma URL HTTP
   */
  async downloadFromUrl(url) {
    try {
      logger.info(`Baixando arquivo de: ${url}`);

      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        timeout: 300000, // 5 minutos
        headers: {
          'User-Agent': 'SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)'
        }
      });

      const writer = fs.createWriteStream(this.zipFile);
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on('finish', () => {
          logger.info('Download HTTP concluído com sucesso');
          resolve(true);
        });
        writer.on('error', reject);
      });
    } catch (error) {
      logger.error('Erro no download HTTP:', error.message);
      return false;
    }
  }

  /**
   * Extrai o arquivo ZIP
   */
  async extractZipFile() {
    return new Promise((resolve, reject) => {
      yauzl.open(this.zipFile, { lazyEntries: true }, (err, zipfile) => {
        if (err) {
          logger.error('Erro ao abrir arquivo ZIP:', err);
          return reject(err);
        }

        zipfile.readEntry();
        zipfile.on('entry', (entry) => {
          if (/\/$/.test(entry.fileName)) {
            // Diretório
            zipfile.readEntry();
          } else {
            // Arquivo
            const extractPath = path.join(this.extractDir, entry.fileName);
            
            // Criar diretório se necessário
            const dir = path.dirname(extractPath);
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true });
            }

            zipfile.openReadStream(entry, (err, readStream) => {
              if (err) {
                logger.error('Erro ao ler entrada do ZIP:', err);
                return reject(err);
              }

              const writeStream = fs.createWriteStream(extractPath);
              readStream.pipe(writeStream);
              
              writeStream.on('close', () => {
                logger.info(`Arquivo extraído: ${entry.fileName}`);
                zipfile.readEntry();
              });
            });
          }
        });

        zipfile.on('end', () => {
          logger.info('Extração do ZIP concluída');
          resolve();
        });

        zipfile.on('error', (err) => {
          logger.error('Erro durante extração:', err);
          reject(err);
        });
      });
    });
  }

  /**
   * Encontra o arquivo de dados extraído
   */
  async findDataFile() {
    try {
      const files = fs.readdirSync(this.extractDir);
      
      // Procurar por arquivo .txt ou .csv
      const dataFile = files.find(file => 
        file.toLowerCase().endsWith('.txt') || 
        file.toLowerCase().endsWith('.csv')
      );

      if (!dataFile) {
        throw new Error('Arquivo de dados não encontrado no ZIP extraído');
      }

      const fullPath = path.join(this.extractDir, dataFile);
      logger.info(`Arquivo de dados encontrado: ${dataFile}`);
      return fullPath;
    } catch (error) {
      logger.error('Erro ao encontrar arquivo de dados:', error);
      throw error;
    }
  }

  /**
   * Processa o arquivo de dados e atualiza o banco
   */
  async processDataFile(filePath) {
    return new Promise((resolve, reject) => {
      const records = [];
      let lineCount = 0;

      logger.info('Iniciando processamento do arquivo de dados...');

      fs.createReadStream(filePath)
        .pipe(csv({
          separator: '|', // Arquivo CAEPI usa pipe como separador
          headers: false, // Vamos definir os headers manualmente
          skipEmptyLines: true
        }))
        .on('data', (data) => {
          lineCount++;
          
          // Pular cabeçalho se existir
          if (lineCount === 1 && this.isHeaderLine(data)) {
            return;
          }

          try {
            const record = this.parseDataLine(data);
            if (record) {
              records.push(record);
            }
          } catch (error) {
            logger.warn(`Erro ao processar linha ${lineCount}:`, error);
          }
        })
        .on('end', async () => {
          try {
            logger.info(`Processamento concluído. ${records.length} registros válidos encontrados.`);
            await this.updateDatabase(records);
            resolve(records.length);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', (error) => {
          logger.error('Erro ao processar arquivo:', error);
          reject(error);
        });
    });
  }

  /**
   * Verifica se a linha é um cabeçalho
   */
  isHeaderLine(data) {
    const firstValue = Object.values(data)[0];
    return firstValue && (
      firstValue.toLowerCase().includes('numero') ||
      firstValue.toLowerCase().includes('ca') ||
      firstValue.toLowerCase().includes('certificado')
    );
  }

  /**
   * Faz o parse de uma linha de dados
   */
  parseDataLine(data) {
    try {
      const values = Object.values(data);

      // Estrutura real do arquivo CAEPI (baseado nos logs):
      // 0: numero_ca
      // 1: data_emissao
      // 2: situacao
      // 3: codigo_produto
      // 4: cnpj_fabricante
      // 5: fabricante
      // 6: origem (Nacional/Importado)
      // 7: tipo_equipamento
      // 8: descricao
      // ... outros campos

      const record = {
        numero_ca: values[0] ? values[0].trim() : null,
        descricao: values[8] ? values[8].trim() : null, // Descrição está na posição 8
        fabricante: values[5] ? values[5].trim() : null, // Fabricante na posição 5
        validade: values[1] ? this.parseDate(values[1]) : null, // Data de emissão na posição 1
        situacao: values[2] ? values[2].trim() : null, // Situação na posição 2
        norma: values[7] ? values[7].trim() : null, // Tipo de equipamento na posição 7
        data_atualizacao: new Date()
      };

      // Validar se tem pelo menos o número do CA
      if (!record.numero_ca || record.numero_ca.length > 100) {
        return null;
      }

      return record;
    } catch (error) {
      logger.warn('Erro ao fazer parse da linha:', error);
      return null;
    }
  }

  /**
   * Converte string de data para objeto Date
   */
  parseDate(dateString) {
    if (!dateString) return null;
    
    try {
      // Tentar diferentes formatos de data
      const formats = [
        /(\d{2})\/(\d{2})\/(\d{4})/, // DD/MM/YYYY
        /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
        /(\d{2})-(\d{2})-(\d{4})/, // DD-MM-YYYY
      ];

      for (const format of formats) {
        const match = dateString.match(format);
        if (match) {
          if (format === formats[1]) {
            // YYYY-MM-DD
            return new Date(match[1], match[2] - 1, match[3]);
          } else {
            // DD/MM/YYYY ou DD-MM-YYYY
            return new Date(match[3], match[2] - 1, match[1]);
          }
        }
      }

      // Tentar parse direto
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? null : date;
    } catch (error) {
      logger.warn(`Erro ao converter data: ${dateString}`, error);
      return null;
    }
  }

  /**
   * Atualiza o banco de dados com os novos registros
   */
  async updateDatabase(records) {
    try {
      logger.info('Iniciando atualização do banco de dados...');
      
      // Limpar tabela existente
      await CaepiCertificado.destroy({ where: {}, truncate: true });
      logger.info('Dados antigos removidos');

      // Inserir novos dados em lotes
      const batchSize = 1000;
      let insertedCount = 0;

      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        await CaepiCertificado.bulkCreate(batch, {
          ignoreDuplicates: true,
          validate: true
        });
        insertedCount += batch.length;
        logger.info(`Inseridos ${insertedCount}/${records.length} registros`);
      }

      logger.info(`Atualização do banco concluída. ${insertedCount} registros inseridos.`);
    } catch (error) {
      logger.error('Erro ao atualizar banco de dados:', error);
      throw error;
    }
  }

  /**
   * Executa o processo completo de atualização
   */
  async updateCaepiData() {
    let downloadResult = null;

    try {
      logger.info('=== INICIANDO ATUALIZAÇÃO DOS DADOS CAEPI ===');

      await this.initTempDirectories();

      // Tentar baixar do FTP primeiro
      downloadResult = await this.downloadFromFTP();

      // Se FTP falhar, tentar fontes alternativas
      if (!downloadResult.success) {
        logger.warn('FTP indisponível. Tentando fontes alternativas...');
        downloadResult = await this.downloadFromFallback();
      }

      if (!downloadResult.success) {
        throw new Error('Não foi possível baixar os dados do CAEPI de nenhuma fonte disponível');
      }

      logger.info(`Dados obtidos com sucesso da fonte: ${downloadResult.source}`);

      // Extrair arquivo
      await this.extractZipFile();

      // Encontrar arquivo de dados
      const dataFile = await this.findDataFile();

      // Processar dados
      const recordCount = await this.processDataFile(dataFile);

      // Limpar arquivos temporários
      await this.cleanupTempFiles();

      logger.info(`=== ATUALIZAÇÃO CAEPI CONCLUÍDA ===`);
      logger.info(`📊 Registros processados: ${recordCount}`);
      logger.info(`📡 Fonte dos dados: ${downloadResult.source}`);

      return {
        success: true,
        recordCount,
        source: downloadResult.source,
        sourceUrl: downloadResult.url || 'FTP Oficial'
      };

    } catch (error) {
      logger.error('Erro durante atualização CAEPI:', error);
      await this.cleanupTempFiles();

      // Incluir informações sobre a fonte que falhou
      const errorInfo = {
        message: error.message,
        source: downloadResult?.source || 'Desconhecida',
        timestamp: new Date().toISOString()
      };

      throw new Error(`Falha na atualização CAEPI: ${error.message} (Fonte: ${errorInfo.source})`);
    }
  }

  /**
   * Busca um certificado por número do CA
   */
  async findCertificateByCA(numeroCA) {
    try {
      const certificate = await CaepiCertificado.findOne({
        where: { numero_ca: numeroCA }
      });
      return certificate;
    } catch (error) {
      logger.error('Erro ao buscar certificado:', error);
      throw error;
    }
  }

  /**
   * Verifica se um CA está válido
   */
  async validateCA(numeroCA) {
    try {
      const certificate = await this.findCertificateByCA(numeroCA);

      if (!certificate) {
        return {
          valid: false,
          status: 'NOT_FOUND',
          message: 'Certificado não encontrado na base de dados'
        };
      }

      const now = new Date();
      const isExpired = certificate.validade && certificate.validade < now;
      const isActive = certificate.situacao && certificate.situacao.toUpperCase() === 'VÁLIDO';

      if (isExpired) {
        return {
          valid: false,
          status: 'EXPIRED',
          message: 'Certificado vencido',
          certificate
        };
      }

      if (!isActive) {
        return {
          valid: false,
          status: 'INACTIVE',
          message: 'Certificado inativo',
          certificate
        };
      }

      return {
        valid: true,
        status: 'VALID',
        message: 'Certificado válido',
        certificate
      };
    } catch (error) {
      logger.error('Erro ao validar CA:', error);
      throw error;
    }
  }

  /**
   * Formata a data de validade para exibição
   */
  formatValidityDate(date) {
    if (!date) return 'Não informado';

    try {
      return new Date(date).toLocaleDateString('pt-BR');
    } catch (error) {
      return 'Data inválida';
    }
  }

  /**
   * Verifica se o certificado está próximo do vencimento (30 dias)
   */
  isNearExpiry(certificate) {
    if (!certificate || !certificate.validade) return false;

    const expiryDate = new Date(certificate.validade);
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));

    return expiryDate <= thirtyDaysFromNow && expiryDate > now;
  }

  /**
   * Calcula dias até o vencimento
   */
  getDaysUntilExpiry(certificate) {
    if (!certificate || !certificate.validade) return null;

    const expiryDate = new Date(certificate.validade);
    const now = new Date();
    const diffTime = expiryDate - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  }
}

module.exports = new CaepiService();
