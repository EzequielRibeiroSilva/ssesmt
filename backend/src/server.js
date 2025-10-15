const express = require('express'); // Fixed alert issue
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const passport = require('passport');
const cookieParser = require('cookie-parser');
const { randomUUID } = require('crypto');

// Import rate limiting middleware
const { relaxedApiLimiter } = require('./middleware/rateLimiting');

// Import security middleware
const {
  createSecurityMiddleware,
  additionalSecurityHeaders,
  cspReportHandler
} = require('./middleware/security.middleware');

// Load environment variables
dotenv.config();

// Initialize monitoring service (deve ser uma das primeiras coisas)
const monitoringService = require('./services/monitoring.service');
monitoringService.initialize();

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const companyRoutes = require('./routes/company.routes');
const unitRoutes = require('./routes/unit.routes');
const employeeRoutes = require('./routes/employee.routes');
const epiRoutes = require('./routes/epi.routes');
const alertRoutes = require('./routes/alert.routes');
const equipmentRoutes = require('./routes/equipment.routes');

const profileRoutes = require('./routes/profile.routes');
const employeeEventRoutes = require('./routes/employeeEvent.routes');
const backupRoutes = require('./routes/backup.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const auditRoutes = require('./routes/audit.routes');
// NOVAS ROTAS PARA SISTEMA DE TREINAMENTOS
const trainingRoutes = require('./routes/training.routes');
const trainingDeliveryRoutes = require('./routes/trainingDelivery.routes');
const trainingAlertRoutes = require('./routes/trainingAlert.routes');
const trainingManagementRoutes = require('./routes/trainingManagement.routes');
const confirmationRoutes = require('./routes/confirmation.routes');
const whatsappRoutes = require('./routes/whatsapp.routes');
const notificationRoutes = require('./routes/notification.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const auxiliarRoutes = require('./routes/auxiliar.routes');
const caepiRoutes = require('./routes/caepi.routes');
const planningRoutes = require('./routes/planning.routes');
const pgrRoutes = require('./routes/pgr.routes');
const pcmsoRoutes = require('./routes/pcmso.routes');
const asoRoutes = require('./routes/aso.routes');
const reportsRoutes = require('./routes/reports.routes');
const publicRoutes = require('./routes/public.routes');

// Import database connection
const { sequelize } = require('./models');

// Import backup service
const autoBackupService = require('./services/autoBackup.service');

// Import passport config
require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5002;

// Middleware de monitoramento (deve vir antes de outros middlewares)
app.use(monitoringService.getRequestHandler());

// Middleware de segurança avançado
app.use(createSecurityMiddleware());
app.use(additionalSecurityHeaders);
app.use(cspReportHandler);
// Configuração CORS segura baseada no ambiente
const corsOptions = {
  origin: function (origin, callback) {
    // Permitir requisições sem origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);

    const allowedOrigins = process.env.NODE_ENV === 'production'
      ? (process.env.CORS_ORIGIN || '').split(',').filter(Boolean)
      : [
          'http://localhost:5173',
          'http://localhost:5174',
          'http://localhost:5175', // Adicionada nova porta
          'http://localhost:3000',
          'http://192.168.1.94:5173',
          'http://192.168.1.94:5174',
          'http://192.168.1.94:5175',
          ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').filter(Boolean) : [])
        ];

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Não permitido pelo CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Cache-Control',
    'Pragma',
    'Expires',
    'X-Requested-With',
    'Accept',
    'Origin',
    'x-request-id'  // ✅ ADICIONADO PARA DEBUG_SST
  ],
  optionsSuccessStatus: 200
};

// Middleware de segurança
const { sanitizeInput } = require('./middleware/validation');
const { suspiciousActivityDetector } = require('./middleware/rateLimiting');

app.use(cors(corsOptions));

// Middleware de correlação de requests para DEBUG_SST
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || randomUUID();
  req.startTime = Date.now();

  // Log detalhado apenas se DEBUG_SST=true
  if (process.env.DEBUG_SST === 'true') {
    console.log(`🔍 [${req.id}] ${req.method} ${req.url}`);
    if (req.body && Object.keys(req.body).length > 0) {
      console.log(`📥 [${req.id}] Body:`, req.body);
    }
  }

  // Override res.json para logar responses
  const originalJson = res.json;
  res.json = function(data) {
    if (process.env.DEBUG_SST === 'true') {
      const duration = Date.now() - req.startTime;
      // Log de objeto removido por segurança
    }
    return originalJson.call(this, data);
  };

  next();
});

app.use(morgan('dev'));

// Configurar cookie parser para cookies seguros
app.use(cookieParser());

// Configurar express para confiar em proxies (para obter IP real)
app.set('trust proxy', 1);

// Middleware de segurança global
app.use(suspiciousActivityDetector);

app.use(express.json({
  limit: '50mb',
  verify: (req, res, buf) => {
    // Verificar se o JSON é válido
    try {
      JSON.parse(buf);
    } catch (e) {
      res.status(400).json({
        success: false,
        message: 'JSON inválido'
      });
      return;
    }
  }
}));

app.use(express.urlencoded({
  extended: true,
  limit: '50mb',
  parameterLimit: 100 // Limitar número de parâmetros
}));

app.use(passport.initialize());

// Sanitização global de entrada
app.use(sanitizeInput);

// Aplicar rate limiting relaxado para todas as rotas da API
app.use('/api/', relaxedApiLimiter);

// Servir arquivos estáticos (uploads) com headers CORS corretos
app.use('/uploads', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
}, express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/employees/bulk-import', require('./routes/employeeBulkImport.routes'));
app.use('/api/epis', epiRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/equipment', equipmentRoutes);

app.use('/api/profile', profileRoutes);
app.use('/api/employee-events', employeeEventRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/audit', auditRoutes);

app.use('/api/functions', require('./routes/function.routes'));
app.use('/api/sectors', require('./routes/sector.routes'));
// NOVAS ROTAS PARA SISTEMA DE TREINAMENTOS
app.use('/api/trainings', trainingRoutes);
app.use('/api/training-deliveries', trainingDeliveryRoutes);
app.use('/api/training-alerts', trainingAlertRoutes);
app.use('/api/training-management', trainingManagementRoutes);
app.use('/api/confirmations', confirmationRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/user-settings', require('./routes/userSettings.routes'));
app.use('/api/auxiliares', auxiliarRoutes);
app.use('/api/key-management', require('./routes/keyManagement.routes'));
app.use('/api/super-admin', require('./routes/superAdmin.routes'));
app.use('/api/caepi', caepiRoutes);
app.use('/api/planning', planningRoutes);
app.use('/api/pgr', pgrRoutes);
app.use('/api/pcmso', pcmsoRoutes);
app.use('/api/asos', asoRoutes);
app.use('/api/exam-types', require('./routes/examType.routes'));
app.use('/api/reports', reportsRoutes);

// 🌐 ROTAS PÚBLICAS (sem autenticação) - CORS específico aplicado nas rotas
app.use('/api/public', (req, res, next) => {
  // Bypass do CORS global para rotas públicas
  next();
}, publicRoutes);

// Rota de teste do Sentry
app.get('/debug-sentry', function mainHandler(req, res) {
  throw new Error('🧪 Teste do Sentry - Backend funcionando!');
});

// Rota de teste do backup por email
app.get('/debug-backup-email', async function(req, res) {
  try {
    const backupEmailService = require('./services/backupEmail.service');
    const path = require('path');

    // Usar o backup mais recente manualmente
    const backupId = 'backup-2025-06-18T12-20-14';
    const filename = `${backupId}.sql`;
    const filePath = path.join(__dirname, '..', 'backups', filename);

    // Verificar se o arquivo existe
    const fs = require('fs');
    if (!fs.existsSync(filePath)) {
      return res.json({
        success: false,
        message: `Arquivo de backup não encontrado: ${filePath}`
      });
    }

    // Obter tamanho do arquivo
    const stats = fs.statSync(filePath);
    const size = stats.size;

    const emailSent = await backupEmailService.sendBackupEmail({
      backupId: backupId,
      filename: filename,
      filePath: filePath,
      size: size,
      createdAt: new Date()
    });

    res.json({
      success: emailSent,
      message: emailSent ? 'Backup enviado por email com sucesso!' : 'Falha ao enviar backup por email',
      backup: {
        id: backupId,
        filename: filename,
        size: `${(size / (1024 * 1024)).toFixed(2)} MB`,
        path: filePath
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erro ao testar envio de backup por email',
      error: error.message
    });
  }
});

// Middleware de erro do Sentry (deve vir antes do error handler customizado)
app.use(monitoringService.getErrorHandler());

// Error handling middleware
app.use((err, req, res, next) => {
  // Capturar erro no monitoramento
  monitoringService.captureError(err, {
    request: req,
    user: req.user
  });

  // Log removido por segurança

  // Erro de validação
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Dados de entrada inválidos',
      errors: err.errors
    });
  }

  // Erro de rate limiting
  if (err.status === 429) {
    return res.status(429).json({
      success: false,
      message: 'Muitas requisições. Tente novamente mais tarde.',
      retryAfter: err.retryAfter
    });
  }

  // Erro de JSON malformado
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'JSON inválido'
    });
  }

  // Erro de payload muito grande
  if (err.code === 'LIMIT_FILE_SIZE' || err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Arquivo ou dados muito grandes'
    });
  }

  // Erro padrão
  res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Erro interno do servidor'
      : err.message || 'Internal Server Error',
  });
});

// Database connection and server start
sequelize.authenticate()
  .then(async () => {
    // Log removido por segurança
    // Verificar e inicializar banco de dados se necessário
    try {
      const autoInitDb = require('../scripts/auto-init-db');
      await autoInitDb();
    } catch (initError) {
      console.error('❌ Erro na inicialização automática do banco:', initError.message);
      console.log('⚠️  Sistema continuará sem inicialização automática...');
      console.log('💡 Execute manualmente: npm run db:init');
    }

    // Iniciar serviço de backup automático
    console.log('🔒 Iniciando serviço de backup automático...');
    try {
      autoBackupService.start();

      // Verificar se o serviço foi iniciado corretamente
      setTimeout(() => {
        const status = autoBackupService.getStatus();
        if (status.isRunning) {
          console.log('✅ Serviço de backup automático iniciado com sucesso');
          console.log(`📅 Próximo backup: ${status.nextScheduledRun}`);
        } else {
          console.log('❌ ERRO: Serviço de backup automático não foi iniciado');
          // Tentar iniciar novamente
          console.log('🔄 Tentando iniciar novamente...');
          autoBackupService.start();

          // Verificação final
          setTimeout(() => {
            const finalStatus = autoBackupService.getStatus();
            if (finalStatus.isRunning) {
              console.log('✅ Serviço de backup automático iniciado na segunda tentativa');
            } else {
              console.log('❌ FALHA CRÍTICA: Serviço de backup automático não conseguiu inicializar');
            }
          }, 1000);
        }
      }, 2000);

    } catch (error) {
      console.error('❌ ERRO ao iniciar serviço de backup automático:', error.message);
    }

    // Inicializar job de alertas de treinamento
    console.log('🔔 Iniciando job de alertas de treinamento...');
    const trainingAlertJob = require('./jobs/trainingAlertJob');
    trainingAlertJob.start();

    // Inicializar job de notificações
    console.log('📧 Iniciando job de notificações...');
    const notificationJob = require('./jobs/notificationJob');
    notificationJob.start();

    // Inicializar job de atualização CAEPI
    console.log('🔄 Iniciando job de atualização CAEPI...');
    const caepiUpdateJob = require('./jobs/caepiUpdateJob');
    caepiUpdateJob.start();

    // Inicializar job de geocodificação
    console.log('🗺️ Iniciando job de geocodificação...');
    const geocodingJob = require('./jobs/geocodingJob');
    geocodingJob.start();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Local: http://localhost:${PORT}`);
      console.log(`Network: http://192.168.1.94:${PORT}`);

      // Garantir que o serviço de backup automático está funcionando após inicialização completa
      setTimeout(() => {
        console.log('🔍 Verificação final do serviço de backup automático...');
        const status = autoBackupService.getStatus();
        if (!status.isRunning) {
          console.log('⚠️ Serviço de backup automático não está ativo - forçando inicialização...');
          autoBackupService.start();

          setTimeout(() => {
            const finalStatus = autoBackupService.getStatus();
            if (finalStatus.isRunning) {
              console.log('✅ Serviço de backup automático forçado com sucesso!');
              console.log(`📅 Próximo backup: ${new Date(finalStatus.nextScheduledRun).toLocaleString('pt-BR')}`);
            } else {
              console.log('❌ FALHA CRÍTICA: Não foi possível inicializar o serviço de backup automático');
            }
          }, 1000);
        } else {
          console.log('✅ Serviço de backup automático já está ativo!');
          console.log(`📅 Próximo backup: ${new Date(status.nextScheduledRun).toLocaleString('pt-BR')}`);
        }
      }, 5000); // Aguardar 5 segundos após inicialização completa
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });

// Export app for testing
module.exports = app;