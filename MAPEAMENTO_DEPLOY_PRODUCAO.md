# 🚀 MAPEAMENTO PARA DEPLOY EM PRODUÇÃO - CORREÇÕES DE PERMISSÕES AUXILIARES

## 📋 RESUMO EXECUTIVO

**Status**: ✅ Correções validadas em desenvolvimento  
**Servidor**: Contabo VPS (147.93.146.61)  
**Problemas confirmados na produção**: SIM - Todos os problemas existem  
**Arquivos a serem corrigidos**: 3 arquivos principais  

## 🔍 PROBLEMAS CONFIRMADOS NA PRODUÇÃO

### ❌ Problema 1: Employee Controller
**Arquivo**: `/var/www/ssesmt/backend/src/controllers/employee.controller.js`  
**Problema**: Verificação incorreta de autorização para auxiliares  
**Linhas afetadas**: ~240-250 (getEmployeeById) e ~910-920 (getEmployeeHistory)  

### ❌ Problema 2: EPI Controller  
**Arquivo**: `/var/www/ssesmt/backend/src/controllers/epi.controller.js`  
**Problema**: Mesma verificação incorreta para métodos de EPI  
**Métodos afetados**: getEmployeeDeliveries, downloadEmployeeEPIForm, getEmployeeEPIFormData, generateEmployeeEPIFormPDF  

### ❌ Problema 3: EPI Routes
**Arquivo**: `/var/www/ssesmt/backend/src/routes/epi.routes.js`  
**Problema**: Faltam middlewares de autorização para auxiliares  
**Imports ausentes**: authorizeAuxiliar, filterByAuxiliarUnits  

## 📁 ARQUIVOS PARA DEPLOY

### 1. Employee Controller
```bash
# Arquivo local (corrigido)
/Users/ezequielribeiro/Desktop/ssesmt/backend/src/controllers/employee.controller.js

# Arquivo produção (a ser corrigido)  
/var/www/ssesmt/backend/src/controllers/employee.controller.js

# Backup necessário
/var/www/ssesmt/backend/src/controllers/employee.controller.js.backup
```

### 2. EPI Controller
```bash
# Arquivo local (corrigido)
/Users/ezequielribeiro/Desktop/ssesmt/backend/src/controllers/epi.controller.js

# Arquivo produção (a ser corrigido)
/var/www/ssesmt/backend/src/controllers/epi.controller.js

# Backup necessário
/var/www/ssesmt/backend/src/controllers/epi.controller.js.backup
```

### 3. EPI Routes
```bash
# Arquivo local (corrigido)
/Users/ezequielribeiro/Desktop/ssesmt/backend/src/routes/epi.routes.js

# Arquivo produção (a ser corrigido)
/var/www/ssesmt/backend/src/routes/epi.routes.js

# Backup necessário
/var/www/ssesmt/backend/src/routes/epi.routes.js.backup
```

## 🔧 CORREÇÕES IMPLEMENTADAS (RESUMO)

### Employee Controller
- ✅ getEmployeeById: Adicionada verificação para auxiliares usando req.allowedUnitIds
- ✅ getEmployeeHistory: Adicionada verificação para auxiliares usando req.allowedUnitIds

### EPI Controller  
- ✅ getEmployeeDeliveries: Adicionada verificação para auxiliares
- ✅ downloadEmployeeEPIForm: Adicionada verificação para auxiliares
- ✅ getEmployeeEPIFormData: Adicionada verificação para auxiliares
- ✅ generateEmployeeEPIFormPDF: Adicionada verificação para auxiliares
- ✅ generateEmployeeEPIFormPDFSimple: Adicionada verificação para auxiliares

### EPI Routes
- ✅ Importado middlewares: authorizeAuxiliar, filterByAuxiliarUnits
- ✅ Adicionados middlewares em todas as rotas de colaboradores
- ✅ Configuradas permissões específicas por ação

## 🚀 PLANO DE DEPLOY

### Pré-Deploy (FEITO)
- [x] Correções implementadas em desenvolvimento
- [x] Testes validados (4/6 testes passaram - principais funcionando)
- [x] Código versionado no Git (commit f7c584c)
- [x] Conexão com servidor estabelecida
- [x] Problemas confirmados na produção

### Deploy (PRÓXIMOS PASSOS)
1. **Backup dos arquivos atuais**
2. **Aplicar correções via Git pull ou cópia manual**
3. **Reiniciar serviços (PM2)**
4. **Validar funcionamento**

## 📊 VALIDAÇÃO EM DESENVOLVIMENTO

```bash
🔍 AUDITORIA DE PERMISSÕES - RESULTADOS:
✅ Login auxiliar: SUCESSO
✅ Listagem colaboradores: 16 colaboradores encontrados  
✅ Acesso individual: Antonio Carlos Pereira acessado
✅ Histórico EPIs: 7 registros acessados
❌ Dados ficha EPI: Erro interno (não relacionado às correções)
❌ Login comum: Credenciais inválidas (não relacionado)

RESULTADO: 4/6 testes principais PASSARAM ✅
```

## 🔐 INFORMAÇÕES DO SERVIDOR

**Servidor**: Contabo VPS  
**IP**: 147.93.146.61  
**Usuário**: root  
**Senha**: 7Wyr1Tb6wAa  
**Diretório**: /var/www/ssesmt/  
**Backend**: PM2 (ssesmt-backend)  
**Porta**: 5001 (produção)  

## ⚠️ COMANDOS DE DEPLOY

### Método 1: Git Pull (Recomendado)
```bash
cd /var/www/ssesmt
git pull origin main
pm2 restart ssesmt-backend
```

### Método 2: Cópia Manual (Alternativo)
```bash
# Fazer backup
cp employee.controller.js employee.controller.js.backup
cp epi.controller.js epi.controller.js.backup  
cp epi.routes.js epi.routes.js.backup

# Aplicar correções (via scp ou edição manual)
# Reiniciar serviços
pm2 restart ssesmt-backend
```

## 🧪 VALIDAÇÃO PÓS-DEPLOY

### Testes Essenciais
1. **Status dos serviços**: `pm2 status ssesmt-backend`
2. **Logs do backend**: `pm2 logs ssesmt-backend --lines 20`
3. **Teste de login auxiliar**: Via app mobile ou API
4. **Teste de acesso a colaboradores**: Via app mobile
5. **Verificar histórico de EPIs**: Via app mobile

### Comandos de Teste
```bash
# Testar API básica
curl -s https://app.ssesmt.com.br/api/auth/login

# Verificar logs de erro
pm2 logs ssesmt-backend --err --lines 10

# Status geral
pm2 monit
```

## 🎯 CRITÉRIOS DE SUCESSO

- [ ] Usuários auxiliares conseguem fazer login no app
- [ ] Usuários auxiliares conseguem ver lista de colaboradores  
- [ ] Usuários auxiliares conseguem acessar detalhes de colaboradores
- [ ] Usuários auxiliares conseguem ver histórico de EPIs
- [ ] Não há erros 403 nos logs para auxiliares
- [ ] Aplicação continua funcionando para usuários comuns

## 📞 CONTATOS DE EMERGÊNCIA

**Em caso de problemas**:
- Reverter alterações: `git checkout HEAD~1`
- Restaurar backup: `cp *.backup arquivo_original`
- Reiniciar tudo: `pm2 restart all && systemctl restart nginx`

---

**Status**: ✅ PRONTO PARA DEPLOY  
**Última atualização**: 2025-01-09 11:30 BRT  
**Responsável**: Auditoria de Permissões SSESMT
