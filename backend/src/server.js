const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const passport = require('passport');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const companyRoutes = require('./routes/company.routes');
const unitRoutes = require('./routes/unit.routes');
const employeeRoutes = require('./routes/employee.routes');
const epiRoutes = require('./routes/epi.routes');
const alertRoutes = require('./routes/alert.routes');
const equipmentRoutes = require('./routes/equipment.routes');
const enhancedSignatureRoutes = require('./routes/enhancedSignature.routes');
const profileRoutes = require('./routes/profile.routes');
const employeeEventRoutes = require('./routes/employeeEvent.routes');
// const backupRoutes = require('./routes/backup.routes');

// Import database connection
const { sequelize } = require('./models');

// Import backup service
const autoBackupService = require('./services/autoBackup.service');

// Import passport config
require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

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
app.use('/api/epis', epiRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/enhanced-signatures', enhancedSignatureRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/employee-events', employeeEventRoutes);
// app.use('/api/backup', backupRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Database connection and server start
sequelize.authenticate()
  .then(() => {
    console.log('Database connection established successfully.');

    // Iniciar serviço de backup automático
    if (process.env.NODE_ENV === 'production') {
      console.log('🔒 Iniciando serviço de backup automático (produção)...');
      autoBackupService.start();
    } else {
      console.log('🔧 Ambiente de desenvolvimento - backup automático disponível via API');
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });