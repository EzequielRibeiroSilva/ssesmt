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

// Import database connection
const { sequelize } = require('./models');

// Import passport config
require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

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
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Unable to connect to the database:', err);
  });