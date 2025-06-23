# 🌐 CONFIGURAÇÃO DNS - app.ssesmt.com.br

## Configuração necessária no seu provedor de DNS

Para que a aplicação funcione corretamente no endereço **app.ssesmt.com.br**, você precisa configurar os seguintes registros DNS:

---

## 📋 **REGISTROS DNS NECESSÁRIOS**

### **1. Registro A para o subdomínio da aplicação:**
```
Tipo: A
Nome: app
Valor: SEU_IP_DO_DROPLET
TTL: 300 (ou padrão)
```

### **2. Registro A para o domínio principal (opcional):**
```
Tipo: A
Nome: @
Valor: SEU_IP_DO_DROPLET
TTL: 300 (ou padrão)
```

### **3. Registro CNAME para www (opcional):**
```
Tipo: CNAME
Nome: www
Valor: ssesmt.com.br
TTL: 300 (ou padrão)
```

---

## 🔧 **CONFIGURAÇÃO POR PROVEDOR**

### **Registro.br (se o domínio for .br):**
1. Acesse o painel do Registro.br
2. Vá em "DNS" → "Zona DNS"
3. Adicione os registros acima
4. Aguarde propagação (até 24h)

### **Cloudflare:**
1. Acesse o painel do Cloudflare
2. Selecione seu domínio
3. Vá em "DNS" → "Records"
4. Adicione os registros A e CNAME
5. Certifique-se que o proxy está **desabilitado** (nuvem cinza)

### **GoDaddy:**
1. Acesse o painel do GoDaddy
2. Vá em "Meus Produtos" → "DNS"
3. Adicione os registros necessários
4. Salve as alterações

### **Hostinger:**
1. Acesse o painel do Hostinger
2. Vá em "Domínios" → "Zona DNS"
3. Adicione os registros A e CNAME
4. Salve as configurações

---

## ✅ **VERIFICAÇÃO DA CONFIGURAÇÃO**

### **Verificar propagação DNS:**
```bash
# Verificar se o DNS está propagado
dig app.ssesmt.com.br

# Verificar de diferentes servidores
nslookup app.ssesmt.com.br 8.8.8.8
nslookup app.ssesmt.com.br 1.1.1.1
```

### **Ferramentas online:**
- https://dnschecker.org/
- https://www.whatsmydns.net/
- https://mxtoolbox.com/

---

## 🚀 **CONFIGURAÇÃO RECOMENDADA COMPLETA**

### **Para máxima flexibilidade:**

| Tipo | Nome | Valor | Descrição |
|------|------|-------|-----------|
| A | @ | SEU_IP_DROPLET | Domínio principal |
| A | app | SEU_IP_DROPLET | Aplicação SSESMT |
| CNAME | www | ssesmt.com.br | Redirecionamento www |
| A | api | SEU_IP_DROPLET | API (opcional) |

---

## 🔄 **REDIRECIONAMENTOS CONFIGURADOS**

O NGINX está configurado para fazer os seguintes redirecionamentos:

### **HTTP → HTTPS:**
- `http://app.ssesmt.com.br` → `https://app.ssesmt.com.br`

### **Domínios independentes:**
- `app.ssesmt.com.br` - Aplicação SSESMT
- `ssesmt.com.br` - **LIVRE** para site institucional futuro
- **NÃO há redirecionamentos** automáticos entre os domínios

---

## ⏱️ **TEMPO DE PROPAGAÇÃO**

### **Típico:**
- **Registro.br:** 2-4 horas
- **Cloudflare:** 5-15 minutos
- **GoDaddy:** 1-2 horas
- **Hostinger:** 30 minutos - 2 horas

### **Máximo:**
- Até 24-48 horas para propagação global completa

---

## 🧪 **TESTE APÓS CONFIGURAÇÃO**

### **1. Verificar resolução DNS:**
```bash
# Deve retornar o IP do seu Droplet
dig +short app.ssesmt.com.br
```

### **2. Testar conectividade:**
```bash
# Deve conectar (mesmo sem SSL ainda)
curl -I http://app.ssesmt.com.br
```

### **3. Verificar no navegador:**
- Acesse: `http://app.ssesmt.com.br`
- Deve carregar a aplicação (mesmo sem SSL)

---

## 🔒 **APÓS CONFIGURAR DNS**

### **1. Execute a configuração SSL:**
```bash
cd /var/www/ssesmt
./configure-ssl.sh
```

### **2. Verifique o funcionamento:**
```bash
./health-check.sh
```

### **3. Teste o acesso HTTPS:**
- `https://app.ssesmt.com.br`

---

## 🆘 **PROBLEMAS COMUNS**

### **DNS não resolve:**
- Verifique se o registro A está correto
- Aguarde mais tempo para propagação
- Teste com diferentes servidores DNS

### **Conecta mas não carrega:**
- Verifique se o Droplet está rodando
- Verifique se o NGINX está ativo
- Verifique logs: `sudo tail -f /var/log/nginx/error.log`

### **SSL não funciona:**
- Certifique-se que o DNS está propagado primeiro
- Execute novamente: `./configure-ssl.sh`
- Verifique logs do Certbot

---

## 📞 **SUPORTE DNS**

### **Comandos úteis:**
```bash
# Verificar todos os registros
dig app.ssesmt.com.br ANY

# Verificar propagação global
for server in 8.8.8.8 1.1.1.1 208.67.222.222; do
  echo "Servidor $server:"
  nslookup app.ssesmt.com.br $server
  echo "---"
done
```

### **Logs para verificar:**
- NGINX: `/var/log/nginx/ssesmt_error.log`
- Certbot: `/var/log/letsencrypt/letsencrypt.log`
- Sistema: `sudo journalctl -u nginx`

---

**✅ Após configurar o DNS corretamente, a aplicação estará acessível em `https://app.ssesmt.com.br`**
