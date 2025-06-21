// Carregar variáveis de ambiente primeiro
require('dotenv').config();

const encryptionService = require('../src/services/encryptionService');

/**
 * Testes unitários para o EncryptionService
 * CRÍTICO: Estes testes devem passar antes de qualquer implementação
 */
describe('EncryptionService', () => {
  
  beforeAll(() => {
    // Configurar variáveis de ambiente para teste
    process.env.ENCRYPTION_KEY = 'dGVzdGUtY2hhdmUtZGUtY3JpcHRvZ3JhZmlhLXNzZXNtdC0yMDI1LXNlZ3VyYQ==';
    process.env.ENCRYPTION_SALT = 'salt-para-testes-ssesmt-2025';
    process.env.ENCRYPTION_ENABLED = 'true';
    process.env.DEBUG_BYPASS_ENCRYPTION = 'false';
  });

  describe('Configuração e Inicialização', () => {
    test('deve inicializar corretamente', () => {
      expect(encryptionService).toBeDefined();
      expect(encryptionService.algorithm).toBe('aes-256-gcm');
      expect(encryptionService.keyLength).toBe(32);
    });

    test('deve validar configuração', () => {
      const stats = encryptionService.getStats();
      expect(stats.algorithm).toBe('aes-256-gcm');
      expect(stats.keyLength).toBe(32);
      expect(stats.enabled).toBe(true);
    });
  });

  describe('Criptografia e Descriptografia', () => {
    test('deve criptografar e descriptografar texto simples', () => {
      const plaintext = 'João da Silva';
      const encrypted = encryptionService.encrypt(plaintext);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(encrypted).toBeDefined();
      expect(encrypted.encrypted).toBeDefined();
      expect(encrypted.iv).toBeDefined();
      expect(encrypted.tag).toBeDefined();
      expect(decrypted).toBe(plaintext);
    });

    test('deve criptografar CPF corretamente', () => {
      const cpf = '123.456.789-00';
      const encrypted = encryptionService.encrypt(cpf);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(cpf);
    });

    test('deve criptografar CNPJ corretamente', () => {
      const cnpj = '12.345.678/0001-90';
      const encrypted = encryptionService.encrypt(cnpj);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(cnpj);
    });

    test('deve lidar com valores nulos', () => {
      expect(encryptionService.encrypt(null)).toBeNull();
      expect(encryptionService.encrypt('')).toBeNull();
      expect(encryptionService.decrypt(null)).toBeNull();
    });

    test('deve gerar dados criptografados diferentes para o mesmo texto', () => {
      const plaintext = 'Maria Santos';
      const encrypted1 = encryptionService.encrypt(plaintext);
      const encrypted2 = encryptionService.encrypt(plaintext);
      
      // IVs diferentes devem gerar dados criptografados diferentes
      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
      expect(encrypted1.iv).not.toBe(encrypted2.iv);
      
      // Mas ambos devem descriptografar para o mesmo texto
      expect(encryptionService.decrypt(encrypted1)).toBe(plaintext);
      expect(encryptionService.decrypt(encrypted2)).toBe(plaintext);
    });
  });

  describe('Métodos de Campo', () => {
    test('deve criptografar campo para banco', () => {
      const value = 'Pedro Oliveira';
      const encryptedField = encryptionService.encryptField(value);
      
      expect(encryptedField).toBeDefined();
      expect(typeof encryptedField).toBe('string');
      
      // Deve ser um JSON válido
      const parsed = JSON.parse(encryptedField);
      expect(parsed.encrypted).toBeDefined();
      expect(parsed.iv).toBeDefined();
      expect(parsed.tag).toBeDefined();
    });

    test('deve descriptografar campo do banco', () => {
      const value = 'Ana Costa';
      const encryptedField = encryptionService.encryptField(value);
      const decryptedField = encryptionService.decryptField(encryptedField);
      
      expect(decryptedField).toBe(value);
    });
  });

  describe('Hash de Busca', () => {
    test('deve gerar hash consistente para busca', () => {
      const value = 'Carlos Silva';
      const hash1 = encryptionService.generateSearchHash(value);
      const hash2 = encryptionService.generateSearchHash(value);
      
      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64); // SHA-256 hex
    });

    test('deve gerar hashes diferentes para valores diferentes', () => {
      const hash1 = encryptionService.generateSearchHash('João');
      const hash2 = encryptionService.generateSearchHash('Maria');
      
      expect(hash1).not.toBe(hash2);
    });

    test('deve ser case-insensitive', () => {
      const hash1 = encryptionService.generateSearchHash('JOÃO SILVA');
      const hash2 = encryptionService.generateSearchHash('joão silva');
      
      expect(hash1).toBe(hash2);
    });

    test('deve remover espaços extras', () => {
      const hash1 = encryptionService.generateSearchHash('  João Silva  ');
      const hash2 = encryptionService.generateSearchHash('João Silva');
      
      expect(hash1).toBe(hash2);
    });
  });

  describe('Validação de Dados', () => {
    test('deve validar dados criptografados válidos', () => {
      const encrypted = encryptionService.encrypt('Teste');
      const isValid = encryptionService.validateEncryptedData(encrypted);
      
      expect(isValid).toBe(true);
    });

    test('deve invalidar dados corrompidos', () => {
      const invalidData = { encrypted: 'abc', iv: 'def' }; // Falta tag
      const isValid = encryptionService.validateEncryptedData(invalidData);
      
      expect(isValid).toBe(false);
    });
  });

  describe('Teste de Integridade', () => {
    test('deve passar no teste de integridade', async () => {
      const result = await encryptionService.testIntegrity();
      expect(result).toBe(true);
    });
  });

  describe('Casos Especiais', () => {
    test('deve lidar com caracteres especiais', () => {
      const specialChars = 'José da Silva & Cia. Ltda. - CNPJ: 12.345.678/0001-90 - Endereço: Rua das Flores, 123 - São Paulo/SP';
      const encrypted = encryptionService.encrypt(specialChars);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(specialChars);
    });

    test('deve lidar com acentos e caracteres UTF-8', () => {
      const utf8Text = 'José da Conceição - Endereço: Rua São João, 123 - Bairro: Coração de Jesus';
      const encrypted = encryptionService.encrypt(utf8Text);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(utf8Text);
    });

    test('deve lidar com textos longos', () => {
      const longText = 'Este é um texto muito longo para testar a capacidade de criptografia do sistema. '.repeat(10);
      const encrypted = encryptionService.encrypt(longText);
      const decrypted = encryptionService.decrypt(encrypted);
      
      expect(decrypted).toBe(longText);
    });
  });

  describe('Performance', () => {
    test('deve criptografar rapidamente', () => {
      const start = Date.now();
      
      for (let i = 0; i < 100; i++) {
        encryptionService.encrypt(`Teste ${i}`);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Menos de 1 segundo para 100 operações
    });

    test('deve descriptografar rapidamente', () => {
      // Preparar dados criptografados
      const encryptedData = [];
      for (let i = 0; i < 100; i++) {
        encryptedData.push(encryptionService.encrypt(`Teste ${i}`));
      }
      
      const start = Date.now();
      
      for (const encrypted of encryptedData) {
        encryptionService.decrypt(encrypted);
      }
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(1000); // Menos de 1 segundo para 100 operações
    });
  });
});

// Executar testes se chamado diretamente
if (require.main === module) {
  console.log('🧪 Executando testes do EncryptionService...');
  
  // Teste básico manual
  try {
    const testValue = 'Teste Manual - João da Silva';
    console.log('📝 Valor original:', testValue);
    
    const encrypted = encryptionService.encrypt(testValue);
    console.log('🔐 Dados criptografados:', encrypted);
    
    const decrypted = encryptionService.decrypt(encrypted);
    console.log('🔓 Valor descriptografado:', decrypted);
    
    console.log('✅ Teste manual passou:', testValue === decrypted);
    
    // Teste de hash
    const hash = encryptionService.generateSearchHash(testValue);
    console.log('🔍 Hash de busca:', hash);
    
    // Teste de integridade
    encryptionService.testIntegrity().then(result => {
      console.log('🔬 Teste de integridade:', result ? '✅ PASSOU' : '❌ FALHOU');
    });
    
  } catch (error) {
    console.error('❌ Erro no teste manual:', error);
  }
}
