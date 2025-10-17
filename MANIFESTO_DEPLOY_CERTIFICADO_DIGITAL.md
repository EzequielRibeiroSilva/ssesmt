# 🚀 MANIFESTO DE DEPLOY - CERTIFICADO DIGITAL e-CNPJ A1

## 🎯 **OBJETIVO**
Deploy atômico e seguro do sistema de certificado digital e-CNPJ A1 no ambiente de produção Contabo.

---

## 📋 **RESUMO EXECUTIVO**

### **✅ STATUS GERAL**
- **Backend**: ✅ 13 arquivos modificados/criados
- **Frontend**: ✅ 2 arquivos modificados/criados  
- **Banco de Dados**: ✅ 1 migration pronta
- **Dependências**: ✅ 5 novas dependências
- **Configuração**: ⚠️ 4 variáveis de ambiente pendentes

### **🔐 FUNCIONALIDADES IMPLEMENTADAS**
1. ✅ Assinatura digital PAdES com e-CNPJ A1
2. ✅ Hash SHA-256 para integridade de documentos
3. ✅ QR Code para validação pública
4. ✅ Sistema de validação sem autenticação
5. ✅ Interface responsiva para validação
6. ✅ Auditoria e rate limiting

---

## 📁 **ARQUIVOS PARA DEPLOY**

### **🔧 BACKEND (13 arquivos)**

#### **Serviços (4 arquivos)**
```
✅ backend/src/services/certService.js (NOVO)
✅ backend/src/services/signingService.js (NOVO)  
✅ backend/src/services/documentValidationService.js (NOVO)
✅ backend/src/services/simplePdfService.js (MODIFICADO)
```

#### **Controllers (2 arquivos)**
```
✅ backend/src/controllers/epi.controller.js (MODIFICADO)
✅ backend/src/controllers/public.controller.js (NOVO)
```

#### **Rotas (1 arquivo)**
```
✅ backend/src/routes/public.routes.js (NOVO)
```

#### **Modelos (1 arquivo)**
```
✅ backend/src/models/documentHash.model.js (NOVO)
```

#### **Migrations (1 arquivo)**
```
✅ backend/src/migrations/20250115000000-create-document-hashes.js (NOVO)
```

#### **Utilitários (1 arquivo)**
```
✅ backend/src/utils/formatters.js (NOVO)
```

#### **Configuração (3 arquivos)**
```
✅ backend/package.json (MODIFICADO - 5 novas dependências)
✅ backend/src/server.js (MODIFICADO - CORS porta 5175)
✅ backend/src/models/index.js (MODIFICADO - import DocumentHash)
```

### **🎨 FRONTEND (2 arquivos)**

#### **Páginas (1 arquivo)**
```
✅ frontend/src/pages/DocumentValidation.jsx (NOVO)
```

#### **Componentes (1 arquivo)**
```
✅ frontend/src/components/EPIFormTemplate.jsx (MODIFICADO - formatação CNPJ)
```

---

## 📦 **DEPENDÊNCIAS PARA INSTALAÇÃO**

### **Backend (5 novas dependências)**
```bash
npm install @signpdf/placeholder-pdfkit@^3.2.4
npm install @signpdf/signer-p12@^3.2.4
npm install @signpdf/signpdf@^3.2.5
npm install node-forge@^1.3.1
npm install qrcode@^1.5.4
```

---

## 🗄️ **BANCO DE DADOS**

### **Migration para Executar**
```bash
# Executar migration da tabela DocumentHashes
npx sequelize-cli db:migrate --migrations-path src/migrations --config config/database.js
```

### **Verificação da Tabela**
```sql
-- Verificar se tabela foi criada
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'DocumentHashes';

-- Verificar estrutura
\d "DocumentHashes"
```

---

## ⚙️ **VARIÁVEIS DE AMBIENTE**

### **❌ PENDENTES (Configurar no Contabo)**
```bash
# Certificado e-CNPJ A1 (OBRIGATÓRIO)
PFX_PATH=/home/user/certs/certificado.pfx
PFX_PASSWORD=senha_do_certificado

# Ambiente de produção (OBRIGATÓRIO)
NODE_ENV=production

# URL do frontend (OBRIGATÓRIO)
FRONTEND_URL=https://app.ssesmt.com.br
```

### **✅ JÁ CONFIGURADAS**
```bash
# Estas já estão no .env do Contabo
DATABASE_URL=postgresql://...
JWT_SECRET=...
EMAIL_USER=...
EMAIL_PASS=...
```

---

## 🔐 **CERTIFICADO e-CNPJ A1**

### **📋 CHECKLIST PRÉ-DEPLOY**
- [ ] Certificado e-CNPJ A1 obtido da Autoridade Certificadora
- [ ] Arquivo .pfx salvo em `/home/user/certs/certificado.pfx`
- [ ] Senha do certificado documentada
- [ ] Permissões do arquivo configuradas (600)
- [ ] Teste de leitura do certificado realizado

### **🔧 COMANDOS DE CONFIGURAÇÃO**
```bash
# Criar diretório para certificados
sudo mkdir -p /home/user/certs

# Copiar certificado (substituir pelo arquivo real)
sudo cp certificado.pfx /home/user/certs/

# Configurar permissões
sudo chmod 600 /home/user/certs/certificado.pfx
sudo chown root:root /home/user/certs/certificado.pfx

# Testar leitura
openssl pkcs12 -info -in /home/user/certs/certificado.pfx -noout
```

---

## 🚀 **ROTEIRO DE DEPLOY**

### **FASE 1: Backup e Preparação**
```bash
# 1. Backup do banco de dados
pg_dump ssesmt_production > backup_pre_certificado_$(date +%Y%m%d_%H%M%S).sql

# 2. Backup dos arquivos
tar -czf backup_ssesmt_$(date +%Y%m%d_%H%M%S).tar.gz /var/www/ssesmt

# 3. Parar aplicação
pm2 stop ssesmt-backend
```

### **FASE 2: Deploy Backend**
```bash
# 1. Navegar para diretório
cd /var/www/ssesmt/backend

# 2. Instalar dependências
npm install @signpdf/placeholder-pdfkit@^3.2.4 @signpdf/signer-p12@^3.2.4 @signpdf/signpdf@^3.2.5 node-forge@^1.3.1 qrcode@^1.5.4

# 3. Executar migration
npx sequelize-cli db:migrate

# 4. Configurar variáveis de ambiente
echo "PFX_PATH=/home/user/certs/certificado.pfx" >> .env
echo "PFX_PASSWORD=SENHA_DO_CERTIFICADO" >> .env
echo "NODE_ENV=production" >> .env
echo "FRONTEND_URL=https://app.ssesmt.com.br" >> .env
```

### **FASE 3: Deploy Frontend**
```bash
# 1. Navegar para diretório
cd /var/www/ssesmt/frontend

# 2. Atualizar variável de ambiente
echo "VITE_API_URL=https://api.ssesmt.com.br/api" > .env.production

# 3. Build de produção
npm run build

# 4. Atualizar NGINX
sudo systemctl reload nginx
```

### **FASE 4: Inicialização**
```bash
# 1. Iniciar backend
pm2 start ssesmt-backend

# 2. Verificar logs
pm2 logs ssesmt-backend

# 3. Verificar status
pm2 status
```

---

## ✅ **TESTES DE VALIDAÇÃO**

### **1. Teste de Geração de PDF**
```bash
# Testar endpoint de geração
curl -X GET "https://api.ssesmt.com.br/api/epis/delivery/employee/EMPLOYEE_ID/generate-pdf-simple" \
  -H "Authorization: Bearer TOKEN" \
  -o teste_certificado.pdf

# Verificar tamanho (deve ser > 250KB se assinado)
ls -la teste_certificado.pdf
```

### **2. Teste de Validação Pública**
```bash
# Testar API de validação
curl -X GET "https://api.ssesmt.com.br/api/public/validate/CODIGO_VALIDACAO"

# Testar página de validação
curl -I "https://app.ssesmt.com.br/validar/CODIGO_VALIDACAO"
```

### **3. Teste de QR Code**
```bash
# Gerar PDF e escanear QR Code com smartphone
# Verificar se direciona para página de validação
```

---

## 🔍 **MONITORAMENTO PÓS-DEPLOY**

### **Logs para Acompanhar**
```bash
# Logs do backend
pm2 logs ssesmt-backend | grep -E "(🔐|✅|❌)"

# Logs do NGINX
sudo tail -f /var/log/nginx/access.log | grep "/api/public/validate"

# Logs do PostgreSQL
sudo tail -f /var/log/postgresql/postgresql-*.log | grep "DocumentHashes"
```

### **Métricas de Sucesso**
- ✅ PDFs gerados com tamanho > 250KB
- ✅ Validações públicas respondendo 200 OK
- ✅ QR Codes escaneáveis e funcionais
- ✅ Zero erros de certificado nos logs

---

## 🚨 **ROLLBACK (Se Necessário)**

### **Procedimento de Emergência**
```bash
# 1. Parar aplicação
pm2 stop ssesmt-backend

# 2. Restaurar backup
tar -xzf backup_ssesmt_TIMESTAMP.tar.gz -C /

# 3. Restaurar banco
psql ssesmt_production < backup_pre_certificado_TIMESTAMP.sql

# 4. Reiniciar aplicação
pm2 start ssesmt-backend
```

---

## 📊 **RESUMO FINAL**

### **✅ PRONTO PARA DEPLOY**
- **Código**: 15 arquivos modificados/criados
- **Dependências**: 5 pacotes npm
- **Banco**: 1 migration
- **Testes**: Sistema funcionando em desenvolvimento

### **⚠️ AÇÕES NECESSÁRIAS**
- **Certificado**: Instalar e-CNPJ A1 real
- **Variáveis**: Configurar 4 variáveis de ambiente
- **DNS**: Configurar domínio para validação pública

### **🎯 RESULTADO ESPERADO**
- **Fichas de EPI**: Assinadas digitalmente com validade jurídica
- **Validação**: Sistema público funcionando
- **Conformidade**: Atendimento à legislação brasileira

**🚀 SISTEMA PRONTO PARA ATIVAÇÃO DO CERTIFICADO e-CNPJ A1 EM PRODUÇÃO!**
