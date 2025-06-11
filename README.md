# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh
# 🛡️ SSESMT - Sistema de Segurança e Saúde no Trabalho

## 📋 **Visão Geral**

O SSESMT é um sistema completo para gestão de Segurança e Saúde no Trabalho, desenvolvido para empresas que precisam gerenciar EPIs (Equipamentos de Proteção Individual), funcionários, treinamentos e conformidade regulatória.

## ✨ **Principais Funcionalidades**

### 🏢 **Gestão Multi-Unidade**
- Suporte a múltiplas empresas e unidades
- Isolamento completo de dados por usuário
- Gestão centralizada com controle granular

### 👥 **Gestão de Funcionários**
- Cadastro completo com dados criptografados
- Status: Ativo, Afastado, Desligado
- Histórico completo de atividades
- Integração com funções e setores

### 🦺 **Gestão de EPIs**
- Cadastro de equipamentos com C.A.
- Controle de entregas e devoluções
- Alertas de vencimento automáticos
- Rastreabilidade completa

### ✅ **Confirmações Digitais**
- Sistema de confirmação por email
- Dados de auditoria completos (IP, dispositivo, localização)
- Códigos únicos para rastreabilidade
- Integração com entrega de EPIs

### 🎓 **Gestão de Treinamentos**
- Cadastro de treinamentos por categoria
- Controle de validade e renovação
- Upload de certificados
- Alertas de vencimento

### 📊 **Analytics Avançado**
- Dashboards personalizáveis
- Widgets configuráveis
- Relatórios em Excel/PDF
- Análise de tendências e insights
- Métricas de conformidade

### 🔒 **Segurança e Auditoria**
- Criptografia de dados sensíveis
- Sistema completo de auditoria
- Controle de acesso por perfil
- Backup automático
- Logs detalhados de todas as operações

## 🚀 **Tecnologias Utilizadas**

### **Frontend**
- **React 18** com Vite
- **ShadCN/UI** para componentes
- **Tailwind CSS** para estilização
- **React Router** para navegação
- **Axios** para requisições HTTP

### **Backend**
- **Node.js** com Express
- **PostgreSQL** como banco de dados
- **Sequelize** como ORM
- **JWT** para autenticação
- **Nodemailer** para emails
- **Node-cron** para tarefas agendadas

### **Segurança**
- **Bcrypt** para hash de senhas
- **Crypto** para criptografia de dados
- **Helmet** para segurança HTTP
- **Rate Limiting** para proteção contra ataques
- **CORS** configurado adequadamente

## 📦 **Instalação e Configuração**

### **Pré-requisitos**
- Node.js 18+
- PostgreSQL 13+
- Git

### **1. Clone o Repositório**
```bash
git clone https://github.com/EzequielRibeiroSilva/ssesmt.git
cd ssesmt
```

### **2. Configuração do Backend**
```bash
cd backend
npm install
```

### **3. Configuração do Banco de Dados**
```bash
# Criar banco de dados PostgreSQL
createdb ssesmt

# Executar migrações
npm run migrate

# Executar seeds (opcional)
npm run seed
```

### **4. Configuração das Variáveis de Ambiente**
```bash
# Copiar arquivo de exemplo
cp .env.example .env

# Editar variáveis conforme necessário
nano .env
```

### **5. Configuração do Frontend**
```bash
cd ../
npm install
```

### **6. Iniciar o Sistema**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
npm run dev
```

## 🔧 **Configuração de Produção**

### **Variáveis de Ambiente Essenciais**
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=seu_usuario
DB_PASSWORD=sua_senha

# JWT
JWT_SECRET=sua_chave_secreta_muito_forte

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu_email@gmail.com
SMTP_PASS=sua_senha_app

# Criptografia
ENCRYPTION_KEY=sua_chave_de_criptografia_32_chars
```

## 📚 **Documentação**

### **Guias Disponíveis**
- [📊 Guia Completo do Analytics](./GUIA_ANALYTICS_SSESMT.md)
- [🔒 Guia de Segurança](./docs/SECURITY.md)
- [🚀 Guia de Deploy](./docs/DEPLOYMENT.md)
- [🔧 API Documentation](./docs/API.md)

### **Estrutura do Projeto**
```
ssesmt/
├── backend/                 # API Node.js
│   ├── src/
│   │   ├── controllers/     # Controladores
│   │   ├── models/          # Modelos Sequelize
│   │   ├── routes/          # Rotas da API
│   │   ├── services/        # Serviços de negócio
│   │   ├── middleware/      # Middlewares
│   │   └── utils/           # Utilitários
│   ├── migrations/          # Migrações do banco
│   └── seeders/            # Seeds do banco
├── src/                     # Frontend React
│   ├── components/          # Componentes reutilizáveis
│   ├── pages/              # Páginas da aplicação
│   ├── services/           # Serviços de API
│   ├── hooks/              # Custom hooks
│   └── utils/              # Utilitários
├── public/                  # Arquivos públicos
└── docs/                   # Documentação
```

## 🎯 **Funcionalidades por Perfil**

### **👑 Administrador**
- Gestão completa de usuários
- Configurações globais do sistema
- Acesso a todas as unidades
- Relatórios consolidados
- Configurações de backup
- Auditoria completa

### **👤 Usuário Comum**
- Gestão de funcionários da sua unidade
- Entrega e controle de EPIs
- Confirmações digitais
- Relatórios da unidade
- Analytics básico
- Gestão de treinamentos

## 📈 **Métricas e Analytics**

### **KPIs Principais**
- Taxa de conformidade de EPIs
- Tempo médio de confirmação digital
- Alertas de vencimento
- Distribuição por setor
- Performance por funcionário
- Tendências temporais

### **Relatórios Disponíveis**
- Relatório de Entregas de EPI
- Relatório de Conformidade
- Relatório de Confirmações Digitais
- Relatório de Treinamentos
- Relatório de Auditoria
- Dashboard Executivo

## 🔐 **Segurança**

### **Medidas Implementadas**
- Criptografia AES-256 para dados sensíveis
- Hash bcrypt para senhas
- JWT com expiração configurável
- Rate limiting por IP
- Logs de auditoria completos
- Validação rigorosa de entrada
- Sanitização de dados
- Proteção contra SQL Injection
- Proteção contra XSS

## 🚀 **Deploy**

### **Opções de Deploy**
- **Docker:** Containerização completa
- **PM2:** Gerenciamento de processos Node.js
- **Nginx:** Proxy reverso e servir arquivos estáticos
- **PostgreSQL:** Banco de dados em produção

### **Monitoramento**
- Logs estruturados
- Métricas de performance
- Alertas de sistema
- Backup automático
- Health checks

## 🤝 **Contribuição**

### **Como Contribuir**
1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### **Padrões de Código**
- ESLint para JavaScript
- Prettier para formatação
- Commits em português brasileiro
- Testes unitários obrigatórios
- Documentação atualizada

## 📄 **Licença**

Este projeto está licenciado sob a Licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

## 📞 **Suporte**

### **Contato**
- **Email:** suporte@ssesmt.com.br
- **GitHub Issues:** [Reportar Bug](https://github.com/EzequielRibeiroSilva/ssesmt/issues)
- **Documentação:** [Wiki do Projeto](https://github.com/EzequielRibeiroSilva/ssesmt/wiki)

### **Status do Projeto**
- ✅ **Estável:** Pronto para produção
- 🔄 **Ativo:** Desenvolvimento contínuo
- 📈 **Crescendo:** Novas funcionalidades sendo adicionadas

---

**Desenvolvido com ❤️ para a segurança no trabalho**

**© 2024 SSESMT - Todos os direitos reservados**
