# 🔧 ESPECIFICAÇÕES TÉCNICAS - IMPLEMENTAÇÃO DE CRIPTOGRAFIA

**Documento Técnico Detalhado para Implementação Segura**

---

## 🔐 **ALGORITMO E CONFIGURAÇÕES DE CRIPTOGRAFIA**

### **Algoritmo Escolhido: AES-256-GCM**
```javascript
const ENCRYPTION_CONFIG = {
  algorithm: 'aes-256-gcm',
  keyLength: 32,      // 256 bits
  ivLength: 16,       // 128 bits
  tagLength: 16,      // 128 bits
  saltLength: 32      // 256 bits para derivação de chave
};
```

**Justificativas:**
- ✅ **AES-256:** Padrão militar, aprovado NIST
- ✅ **GCM Mode:** Autenticação integrada (AEAD)
- ✅ **Performance:** Otimizado para hardware moderno
- ✅ **Segurança:** Resistente a ataques conhecidos

---

## 🏗️ **ESTRUTURA DO SERVIÇO DE CRIPTOGRAFIA**

### **EncryptionService.js - Implementação Completa**
```javascript
const crypto = require('crypto');

class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyLength = 32;
    this.ivLength = 16;
    this.tagLength = 16;
    this.saltLength = 32;
    
    // Derivar chave mestra
    this.masterKey = this.deriveKey(
      process.env.ENCRYPTION_KEY,
      process.env.ENCRYPTION_SALT || 'ssesmt-default-salt'
    );
  }

  /**
   * Derivar chave usando PBKDF2
   */
  deriveKey(password, salt) {
    return crypto.pbkdf2Sync(
      password,
      salt,
      100000, // 100k iterações
      this.keyLength,
      'sha256'
    );
  }

  /**
   * Criptografar dados
   */
  encrypt(plaintext) {
    if (!plaintext || plaintext === '') return null;
    
    try {
      // Gerar IV aleatório
      const iv = crypto.randomBytes(this.ivLength);
      
      // Criar cipher
      const cipher = crypto.createCipher(this.algorithm, this.masterKey, iv);
      
      // Criptografar
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Obter tag de autenticação
      const tag = cipher.getAuthTag();
      
      // Retornar estrutura completa
      return {
        encrypted: encrypted,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        algorithm: this.algorithm,
        version: '1.0'
      };
    } catch (error) {
      console.error('❌ Erro na criptografia:', error);
      throw new Error('Falha na criptografia de dados');
    }
  }

  /**
   * Descriptografar dados
   */
  decrypt(encryptedData) {
    if (!encryptedData) return null;
    
    try {
      // Parse dos dados criptografados
      let parsedData;
      if (typeof encryptedData === 'string') {
        parsedData = JSON.parse(encryptedData);
      } else {
        parsedData = encryptedData;
      }
      
      const { encrypted, iv, tag, algorithm } = parsedData;
      
      // Validar algoritmo
      if (algorithm !== this.algorithm) {
        throw new Error('Algoritmo de criptografia incompatível');
      }
      
      // Criar decipher
      const decipher = crypto.createDecipher(
        algorithm,
        this.masterKey,
        Buffer.from(iv, 'hex')
      );
      
      // Definir tag de autenticação
      decipher.setAuthTag(Buffer.from(tag, 'hex'));
      
      // Descriptografar
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('❌ Erro na descriptografia:', error);
      throw new Error('Falha na descriptografia de dados');
    }
  }

  /**
   * Criptografar campo para armazenamento no banco
   */
  encryptField(value) {
    if (!value) return null;
    const encrypted = this.encrypt(value);
    return JSON.stringify(encrypted);
  }

  /**
   * Descriptografar campo do banco
   */
  decryptField(encryptedValue) {
    if (!encryptedValue) return null;
    return this.decrypt(encryptedValue);
  }

  /**
   * Validar integridade dos dados criptografados
   */
  validateEncryptedData(encryptedData) {
    try {
      const parsed = typeof encryptedData === 'string' 
        ? JSON.parse(encryptedData) 
        : encryptedData;
      
      return !!(parsed.encrypted && parsed.iv && parsed.tag && parsed.algorithm);
    } catch {
      return false;
    }
  }

  /**
   * Gerar hash para busca (não reversível)
   */
  generateSearchHash(value) {
    if (!value) return null;
    return crypto.createHash('sha256')
      .update(value.toLowerCase().trim())
      .digest('hex');
  }
}

module.exports = new EncryptionService();
```

---

## 🗄️ **ESTRUTURA DE BANCO DE DADOS**

### **Migração para Campos Criptografados**
```sql
-- Migração 20250621000001-add-encrypted-fields.sql

-- EMPLOYEES
ALTER TABLE "Employees" ADD COLUMN "name_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "name_search_hash" VARCHAR(64);
ALTER TABLE "Employees" ADD COLUMN "cpf_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "cpf_search_hash" VARCHAR(64);
ALTER TABLE "Employees" ADD COLUMN "phone_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "address_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "email_encrypted" TEXT;

-- USERS
ALTER TABLE "Users" ADD COLUMN "name_encrypted" TEXT;
ALTER TABLE "Users" ADD COLUMN "name_search_hash" VARCHAR(64);
ALTER TABLE "Users" ADD COLUMN "phone_encrypted" TEXT;
ALTER TABLE "Users" ADD COLUMN "address_encrypted" TEXT;

-- COMPANIES
ALTER TABLE "Companies" ADD COLUMN "name_encrypted" TEXT;
ALTER TABLE "Companies" ADD COLUMN "name_search_hash" VARCHAR(64);
ALTER TABLE "Companies" ADD COLUMN "cnpj_encrypted" TEXT;
ALTER TABLE "Companies" ADD COLUMN "cnpj_search_hash" VARCHAR(64);
ALTER TABLE "Companies" ADD COLUMN "phone_encrypted" TEXT;
ALTER TABLE "Companies" ADD COLUMN "address_encrypted" TEXT;
ALTER TABLE "Companies" ADD COLUMN "email_encrypted" TEXT;

-- UNITS
ALTER TABLE "Units" ADD COLUMN "name_encrypted" TEXT;
ALTER TABLE "Units" ADD COLUMN "name_search_hash" VARCHAR(64);
ALTER TABLE "Units" ADD COLUMN "cnpj_encrypted" TEXT;
ALTER TABLE "Units" ADD COLUMN "cnpj_search_hash" VARCHAR(64);
ALTER TABLE "Units" ADD COLUMN "phone_encrypted" TEXT;
ALTER TABLE "Units" ADD COLUMN "address_encrypted" TEXT;
ALTER TABLE "Units" ADD COLUMN "email_encrypted" TEXT;

-- Índices para busca eficiente
CREATE INDEX idx_employees_name_search ON "Employees"("name_search_hash");
CREATE INDEX idx_employees_cpf_search ON "Employees"("cpf_search_hash");
CREATE INDEX idx_companies_name_search ON "Companies"("name_search_hash");
CREATE INDEX idx_companies_cnpj_search ON "Companies"("cnpj_search_hash");
CREATE INDEX idx_units_name_search ON "Units"("name_search_hash");
CREATE INDEX idx_units_cnpj_search ON "Units"("cnpj_search_hash");
```

---

## 🔧 **IMPLEMENTAÇÃO NOS MODELOS SEQUELIZE**

### **Employee Model com Criptografia**
```javascript
const { DataTypes } = require('sequelize');
const encryptionService = require('../services/encryptionService');

module.exports = (sequelize) => {
  const Employee = sequelize.define('Employee', {
    // ... campos existentes ...
    
    // Campos criptografados
    name_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    name_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    cpf_encrypted: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    cpf_search_hash: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    // ... outros campos criptografados ...
  }, {
    timestamps: true,
    hooks: {
      // Hook para criptografar antes de salvar
      beforeCreate: async (employee) => {
        await encryptSensitiveFields(employee);
      },
      
      beforeUpdate: async (employee) => {
        await encryptSensitiveFields(employee);
      },
      
      // Hook para descriptografar após buscar
      afterFind: (result) => {
        if (Array.isArray(result)) {
          result.forEach(employee => decryptSensitiveFields(employee));
        } else if (result) {
          decryptSensitiveFields(result);
        }
      }
    }
  });

  // Função para criptografar campos sensíveis
  async function encryptSensitiveFields(employee) {
    if (employee.name && employee.changed('name')) {
      employee.name_encrypted = encryptionService.encryptField(employee.name);
      employee.name_search_hash = encryptionService.generateSearchHash(employee.name);
    }
    
    if (employee.cpf && employee.changed('cpf')) {
      employee.cpf_encrypted = encryptionService.encryptField(employee.cpf);
      employee.cpf_search_hash = encryptionService.generateSearchHash(employee.cpf);
    }
    
    // ... outros campos ...
  }

  // Função para descriptografar campos sensíveis
  function decryptSensitiveFields(employee) {
    if (employee.name_encrypted) {
      employee.name = encryptionService.decryptField(employee.name_encrypted);
    }
    
    if (employee.cpf_encrypted) {
      employee.cpf = encryptionService.decryptField(employee.cpf_encrypted);
    }
    
    // ... outros campos ...
  }

  return Employee;
};
```

---

## 🔍 **IMPLEMENTAÇÃO DE BUSCA COM DADOS CRIPTOGRAFADOS**

### **Serviço de Busca Segura**
```javascript
class SecureSearchService {
  /**
   * Buscar colaboradores por nome (usando hash)
   */
  static async searchEmployeesByName(searchTerm, companyId) {
    const searchHash = encryptionService.generateSearchHash(searchTerm);
    
    return await Employee.findAll({
      where: {
        CompanyId: companyId,
        name_search_hash: searchHash
      }
    });
  }

  /**
   * Buscar por CPF (usando hash)
   */
  static async searchEmployeesByCPF(cpf, companyId) {
    const cpfHash = encryptionService.generateSearchHash(cpf);
    
    return await Employee.findAll({
      where: {
        CompanyId: companyId,
        cpf_search_hash: cpfHash
      }
    });
  }

  /**
   * Busca fuzzy (descriptografar e comparar)
   * ATENÇÃO: Usar apenas para buscas pequenas
   */
  static async fuzzySearchEmployees(searchTerm, companyId, limit = 50) {
    const employees = await Employee.findAll({
      where: { CompanyId: companyId },
      limit: limit
    });
    
    const searchLower = searchTerm.toLowerCase();
    
    return employees.filter(employee => {
      return employee.name && 
             employee.name.toLowerCase().includes(searchLower);
    });
  }
}
```

---

## 📊 **MONITORAMENTO E MÉTRICAS**

### **Métricas de Performance**
```javascript
class EncryptionMetrics {
  static async logEncryptionOperation(operation, duration, success) {
    await AuditLog.create({
      action: `ENCRYPTION_${operation.toUpperCase()}`,
      duration: duration,
      success: success,
      timestamp: new Date()
    });
  }

  static async getEncryptionStats() {
    const stats = await AuditLog.findAll({
      where: {
        action: {
          [Op.like]: 'ENCRYPTION_%'
        },
        createdAt: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) // 24h
        }
      },
      attributes: [
        'action',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('AVG', sequelize.col('duration')), 'avg_duration'],
        [sequelize.fn('MAX', sequelize.col('duration')), 'max_duration']
      ],
      group: ['action']
    });
    
    return stats;
  }
}
```

---

## ⚠️ **CONFIGURAÇÕES DE SEGURANÇA**

### **Variáveis de Ambiente Necessárias**
```env
# Criptografia
ENCRYPTION_ENABLED=true
ENCRYPTION_KEY=<chave-256-bits-base64>
ENCRYPTION_SALT=<salt-256-bits-base64>
ENCRYPTION_KEY_VERSION=1

# Monitoramento
ENCRYPTION_PERFORMANCE_MONITORING=true
ENCRYPTION_ERROR_ALERTS=true

# Desenvolvimento
DEBUG_BYPASS_ENCRYPTION=false
DEVELOPMENT_MODE=false
```

### **Validações de Segurança**
```javascript
// Validar configuração na inicialização
function validateEncryptionConfig() {
  if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length < 44) {
    throw new Error('ENCRYPTION_KEY deve ter pelo menos 256 bits (44 chars base64)');
  }
  
  if (process.env.NODE_ENV === 'production' && process.env.DEBUG_BYPASS_ENCRYPTION === 'true') {
    throw new Error('DEBUG_BYPASS_ENCRYPTION não pode estar ativo em produção');
  }
}
```

---

## 🔄 **SCRIPT DE MIGRAÇÃO DE DADOS**

### **Migração Segura em Lotes**
```javascript
async function migrateExistingDataSafely() {
  const BATCH_SIZE = 100;
  const models = ['Employee', 'User', 'Company', 'Unit'];
  
  for (const modelName of models) {
    console.log(`🔄 Migrando dados do modelo: ${modelName}`);
    
    const Model = require(`../models/${modelName.toLowerCase()}.model`);
    let offset = 0;
    let migrated = 0;
    
    while (true) {
      const records = await Model.findAll({
        limit: BATCH_SIZE,
        offset: offset,
        raw: true
      });
      
      if (records.length === 0) break;
      
      for (const record of records) {
        try {
          const updates = {};
          
          // Migrar campos específicos por modelo
          if (record.name) {
            updates.name_encrypted = encryptionService.encryptField(record.name);
            updates.name_search_hash = encryptionService.generateSearchHash(record.name);
          }
          
          if (record.cpf) {
            updates.cpf_encrypted = encryptionService.encryptField(record.cpf);
            updates.cpf_search_hash = encryptionService.generateSearchHash(record.cpf);
          }
          
          // ... outros campos ...
          
          await Model.update(updates, {
            where: { id: record.id }
          });
          
          migrated++;
        } catch (error) {
          console.error(`❌ Erro ao migrar registro ${record.id}:`, error);
        }
      }
      
      offset += BATCH_SIZE;
      console.log(`✅ Migrados ${migrated} registros de ${modelName}...`);
    }
    
    console.log(`✅ Migração de ${modelName} concluída: ${migrated} registros`);
  }
}
```

Este plano técnico detalhado garante uma implementação segura e controlada da criptografia, mantendo a integridade e funcionalidade do sistema SSESMT.
