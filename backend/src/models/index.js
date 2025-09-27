const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

// Importar logger seguro
const logger = require('../utils/logger');

// Configurar Sequelize baseado no tipo de banco
let sequelize;

if (process.env.DB_TYPE === 'sqlite') {
  // Configuração SQLite
  const dbPath = process.env.DB_PATH || './database.sqlite';
  logger.info(`Configurando SQLite: ${dbPath}`);

  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: process.env.NODE_ENV === 'development' ? (msg) => logger.debug('SQL Query', { query: msg }) : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
} else {
  // Configuração PostgreSQL (padrão)
  // Validar variáveis de ambiente obrigatórias para PostgreSQL
  const requiredEnvVars = ['DB_NAME', 'DB_USER', 'DB_HOST'];
  requiredEnvVars.forEach(envVar => {
    if (!process.env[envVar]) {
      logger.error(`Variável de ambiente obrigatória não encontrada: ${envVar}`);
      process.exit(1);
    }
  });

  logger.info(`Configurando PostgreSQL: ${process.env.DB_HOST}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME}`);

  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      timezone: '-03:00', // Timezone do Brasil (GMT-3)
      dialectOptions: {
        useUTC: false, // Para não usar UTC
        dateStrings: true,
        typeCast: true
      },
      logging: process.env.NODE_ENV === 'development' ? (msg) => logger.debug('SQL Query', { query: msg }) : false,
      pool: {
        max: 20,
        min: 5,
        acquire: 30000,
        idle: 10000
      }
    }
  );
}

// Import models
const User = require('./user.model')(sequelize);
const Company = require('./company.model')(sequelize);
const Unit = require('./unit.model')(sequelize);
const Employee = require('./employee.model')(sequelize);
const Equipment = require('./equipment.model')(sequelize);
const EquipmentDelivery = require('./equipmentDelivery.model')(sequelize);
const Alert = require('./alert.model')(sequelize);
const EmployeeHistory = require('./employeeHistory.model')(sequelize);
const EmployeeEvent = require('./employeeEvent.model')(sequelize);

const AuditLog = require('./auditLog.model')(sequelize);
const Function = require('./function.model')(sequelize);
const FunctionEquipment = require('./functionEquipment.model')(sequelize);
const Sector = require('./sector.model')(sequelize);
// NOVOS MODELOS PARA SISTEMA DE TREINAMENTOS
const Training = require('./training.model')(sequelize);
const TrainingDelivery = require('./trainingDelivery.model')(sequelize);
const TrainingAlert = require('./trainingAlert.model')(sequelize);
const FunctionTraining = require('./functionTraining.model')(sequelize);
const DigitalConfirmation = require('./digitalConfirmation.model')(sequelize);
// MODELO DE CONFIGURAÇÕES DE USUÁRIO
const UserSettings = require('./userSettings.model')(sequelize);
// MODELO PARA SISTEMA DE AUXILIARES
const AuxiliarUnitAccess = require('./auxiliarUnitAccess.model')(sequelize);
// MODELO PARA GESTÃO DE CHAVES DE SEGURANÇA
const KeyRotation = require('./keyRotation.model')(sequelize);
// MODELO PARA CERTIFICADOS CAEPI
const CaepiCertificado = require('./caepiCertificado.model')(sequelize);
// MODELOS PARA SISTEMA PGR
const Risk = require('./Risk')(sequelize);
const PGR = require('./PGR')(sequelize);
const PGRFunction = require('./PGRFunction')(sequelize);
const PGRRisk = require('./PGRRisk')(sequelize);
const PGREquipment = require('./PGREquipment')(sequelize);
// MODELOS PARA SISTEMA PCMSO
const PCMSO = require('./PCMSO')(sequelize);
const ExamType = require('./ExamType')(sequelize);
const PCMSOSectorExam = require('./PCMSOSectorExam')(sequelize);
const PCMSOFunctionExam = require('./PCMSOFunctionExam')(sequelize);
// MODELOS PARA SISTEMA ASO
const ASO = require('./ASO')(sequelize);
const ASOExam = require('./ASOExam')(sequelize);

// Define associations
User.hasOne(Company);
Company.belongsTo(User);

// Associação User -> UserSettings
User.hasOne(UserSettings, { foreignKey: 'userId', as: 'settings' });
UserSettings.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Company.hasMany(Employee);
Employee.belongsTo(Company);

// RELACIONAMENTO CRÍTICO PARA ISOLAMENTO DE DADOS
Company.hasMany(Equipment, { foreignKey: 'CompanyId', as: 'equipments' });
Equipment.belongsTo(Company, { foreignKey: 'CompanyId', as: 'company' });

Employee.hasMany(EquipmentDelivery);
EquipmentDelivery.belongsTo(Employee);

Equipment.hasMany(EquipmentDelivery);
EquipmentDelivery.belongsTo(Equipment);

// User → EquipmentDelivery (1:N) - quem registrou
User.hasMany(EquipmentDelivery, { foreignKey: 'registeredBy', as: 'registeredEquipmentDeliveries' });
EquipmentDelivery.belongsTo(User, { foreignKey: 'registeredBy', as: 'registeredByUser' });

Employee.hasMany(Alert);
Alert.belongsTo(Employee);

EquipmentDelivery.hasMany(Alert);
Alert.belongsTo(EquipmentDelivery);

Employee.hasMany(EmployeeHistory, { foreignKey: 'employeeId' });
EmployeeHistory.belongsTo(Employee, { foreignKey: 'employeeId' });

User.hasMany(EmployeeHistory, { foreignKey: 'updatedBy' });
EmployeeHistory.belongsTo(User, { foreignKey: 'updatedBy' });

// EmployeeEvent associations
Employee.hasMany(EmployeeEvent, { foreignKey: 'employeeId', as: 'events' });
EmployeeEvent.belongsTo(Employee, { foreignKey: 'employeeId', as: 'employee' });

User.hasMany(EmployeeEvent, { foreignKey: 'createdBy', as: 'createdEvents' });
EmployeeEvent.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });



// NOVOS RELACIONAMENTOS PARA SISTEMA MULTI-UNIDADES
// Company → Units (1:N)
Company.hasMany(Unit, { foreignKey: 'CompanyId', as: 'units' });
Unit.belongsTo(Company, { foreignKey: 'CompanyId', as: 'company' });

// Unit → Employees (1:N) - NOVO relacionamento principal
Unit.hasMany(Employee, { foreignKey: 'UnitId', as: 'employees' });
Employee.belongsTo(Unit, { foreignKey: 'UnitId', as: 'unit' });

// Relacionamentos de Auditoria
User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Company.hasMany(AuditLog, { foreignKey: 'companyId', as: 'auditLogs' });
AuditLog.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });

Unit.hasMany(AuditLog, { foreignKey: 'unitId', as: 'auditLogs' });
AuditLog.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });

// Relacionamentos de Funções
Company.hasMany(Function, { foreignKey: 'companyId', as: 'functions' });
Function.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });

Employee.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });
Function.hasMany(Employee, { foreignKey: 'functionId', as: 'employees' });

// Relacionamentos de Setores
Company.hasMany(Sector, { foreignKey: 'companyId', as: 'sectors' });
Sector.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });

Employee.belongsTo(Sector, { foreignKey: 'sectorId', as: 'sector' });
Sector.hasMany(Employee, { foreignKey: 'sectorId', as: 'employees' });

// Relacionamento Setor-Função (1:N) - Setor pode ter várias funções
Function.belongsTo(Sector, { foreignKey: 'sectorId', as: 'sector' });
Sector.hasMany(Function, { foreignKey: 'sectorId', as: 'functions' });

// Relacionamentos Function-Equipment (N:N)
Function.belongsToMany(Equipment, {
  through: FunctionEquipment,
  foreignKey: 'functionId',
  otherKey: 'equipmentId',
  as: 'equipments'
});

Equipment.belongsToMany(Function, {
  through: FunctionEquipment,
  foreignKey: 'equipmentId',
  otherKey: 'functionId',
  as: 'functions'
});

// Relacionamentos diretos com FunctionEquipment
Function.hasMany(FunctionEquipment, { foreignKey: 'functionId', as: 'functionEquipments' });
FunctionEquipment.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });

Equipment.hasMany(FunctionEquipment, { foreignKey: 'equipmentId', as: 'functionEquipments' });
FunctionEquipment.belongsTo(Equipment, { foreignKey: 'equipmentId', as: 'equipment' });

// NOVOS RELACIONAMENTOS PARA SISTEMA DE TREINAMENTOS

// Company → Training (1:N)
Company.hasMany(Training, { foreignKey: 'CompanyId', as: 'trainings' });
Training.belongsTo(Company, { foreignKey: 'CompanyId', as: 'company' });

// Employee → TrainingDelivery (1:N)
Employee.hasMany(TrainingDelivery, { foreignKey: 'EmployeeId', as: 'trainingDeliveries' });
TrainingDelivery.belongsTo(Employee, { foreignKey: 'EmployeeId', as: 'employee' });

// Training → TrainingDelivery (1:N)
Training.hasMany(TrainingDelivery, { foreignKey: 'TrainingId', as: 'deliveries' });
TrainingDelivery.belongsTo(Training, { foreignKey: 'TrainingId', as: 'training' });

// User → TrainingDelivery (1:N) - quem registrou
User.hasMany(TrainingDelivery, { foreignKey: 'registeredBy', as: 'registeredTrainingDeliveries' });
TrainingDelivery.belongsTo(User, { foreignKey: 'registeredBy', as: 'registeredByUser' });

// Employee → Training// Alert removido por segurança
Employee.hasMany(TrainingAlert, { foreignKey: 'EmployeeId', as: 'trainingAlerts' });
TrainingAlert.belongsTo(Employee, { foreignKey: 'EmployeeId', as: 'employee' });

// TrainingDelivery → Training// Alert removido por segurança
TrainingDelivery.hasMany(TrainingAlert, { foreignKey: 'TrainingDeliveryId', as: 'alerts' });
TrainingAlert.belongsTo(TrainingDelivery, { foreignKey: 'TrainingDeliveryId', as: 'trainingDelivery' });

// User → TrainingAlert (1:N) - quem resolveu
User.hasMany(TrainingAlert, { foreignKey: 'resolvedBy', as: 'resolvedTrainingAlerts' });
TrainingAlert.belongsTo(User, { foreignKey: 'resolvedBy', as: 'resolvedByUser' });

// Function ↔ Training (N:N) através de FunctionTraining
Function.belongsToMany(Training, {
  through: FunctionTraining,
  foreignKey: 'functionId',
  otherKey: 'trainingId',
  as: 'trainings'
});

Training.belongsToMany(Function, {
  through: FunctionTraining,
  foreignKey: 'trainingId',
  otherKey: 'functionId',
  as: 'functions'
});

// Relacionamentos diretos com FunctionTraining
Function.hasMany(FunctionTraining, { foreignKey: 'functionId', as: 'functionTrainings' });
FunctionTraining.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });

Training.hasMany(FunctionTraining, { foreignKey: 'trainingId', as: 'functionTrainings' });
FunctionTraining.belongsTo(Training, { foreignKey: 'trainingId', as: 'training' });

// Relacionamentos DigitalConfirmation
DigitalConfirmation.belongsTo(Employee, { foreignKey: 'employeeId' });
DigitalConfirmation.belongsTo(Company, { foreignKey: 'CompanyId' });
DigitalConfirmation.belongsTo(Unit, { foreignKey: 'UnitId' });
Employee.hasMany(DigitalConfirmation, { foreignKey: 'employeeId' });
Company.hasMany(DigitalConfirmation, { foreignKey: 'CompanyId' });
Unit.hasMany(DigitalConfirmation, { foreignKey: 'UnitId' });

// RELACIONAMENTOS PARA SISTEMA DE AUXILIARES

// User (auxiliar) → AuxiliarUnitAccess (1:N)
User.hasMany(AuxiliarUnitAccess, { foreignKey: 'auxiliarId', as: 'unitAccesses' });
AuxiliarUnitAccess.belongsTo(User, { foreignKey: 'auxiliarId', as: 'auxiliar' });

// Unit → AuxiliarUnitAccess (1:N)
Unit.hasMany(AuxiliarUnitAccess, { foreignKey: 'unitId', as: 'auxiliarAccesses' });
AuxiliarUnitAccess.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });

// User (common) → AuxiliarUnitAccess (1:N) - quem criou o acesso
User.hasMany(AuxiliarUnitAccess, { foreignKey: 'createdBy', as: 'createdAccesses' });
AuxiliarUnitAccess.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// User (common) → User (auxiliar) (1:N) - quem criou o auxiliar
User.hasMany(User, { foreignKey: 'createdBy', as: 'createdAuxiliares' });
User.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// RELACIONAMENTOS PARA GESTÃO DE CHAVES DE SEGURANÇA
User.hasMany(KeyRotation, { foreignKey: 'executedBy', as: 'keyRotations' });
KeyRotation.belongsTo(User, { foreignKey: 'executedBy', as: 'executor' });

// === ASSOCIAÇÕES PGR ===
// PGR → Company (N:1)
PGR.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });
Company.hasMany(PGR, { foreignKey: 'companyId', as: 'pgrs' });

// PGR → Unit (N:1) - REATIVADO: Campo unitId existe no banco
PGR.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });
Unit.hasMany(PGR, { foreignKey: 'unitId', as: 'pgrs' });

// PGR → Functions (N:M através de PGRFunction)
PGR.belongsToMany(Function, { through: PGRFunction, foreignKey: 'pgrId', as: 'functions' });
Function.belongsToMany(PGR, { through: PGRFunction, foreignKey: 'functionId', as: 'pgrs' });

// PGR → Risks (N:M através de PGRRisk)
PGR.belongsToMany(Risk, { through: PGRRisk, foreignKey: 'pgrId', as: 'risks' });
Risk.belongsToMany(PGR, { through: PGRRisk, foreignKey: 'riskId', as: 'pgrs' });

// PGR → Equipment (N:M através de PGREquipment)
PGR.belongsToMany(Equipment, { through: PGREquipment, foreignKey: 'pgrId', as: 'equipments' });
Equipment.belongsToMany(PGR, { through: PGREquipment, foreignKey: 'equipmentId', as: 'pgrs' });

// Associações diretas com tabelas de junção
PGR.hasMany(PGRFunction, { foreignKey: 'pgrId', as: 'pgrFunctions' });
PGRFunction.belongsTo(PGR, { foreignKey: 'pgrId', as: 'pgr' });
PGRFunction.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });
PGRFunction.belongsTo(Sector, { foreignKey: 'sectorId', as: 'sector' });

PGR.hasMany(PGRRisk, { foreignKey: 'pgrId', as: 'pgrRisks' });
PGRRisk.belongsTo(PGR, { foreignKey: 'pgrId', as: 'pgr' });
PGRRisk.belongsTo(Risk, { foreignKey: 'riskId', as: 'risk' });
PGRRisk.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });

PGR.hasMany(PGREquipment, { foreignKey: 'pgrId', as: 'pgrEquipments' });
PGREquipment.belongsTo(PGR, { foreignKey: 'pgrId', as: 'pgr' });
PGREquipment.belongsTo(Equipment, { foreignKey: 'equipmentId', as: 'equipment' });
PGREquipment.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });

// === ASSOCIAÇÕES PCMSO ===
// PGR → PCMSO (1:1) - Relacionamento principal
PGR.hasOne(PCMSO, { foreignKey: 'pgrId', as: 'pcmso' });
PCMSO.belongsTo(PGR, { foreignKey: 'pgrId', as: 'pgr' });

// PCMSO → Company (N:1) - Herdado do PGR
PCMSO.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });
Company.hasMany(PCMSO, { foreignKey: 'companyId', as: 'pcmsos' });

// === ASSOCIAÇÕES EXAM TYPES ===
// ExamType → Company (N:1) - Para exames customizados
ExamType.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });
Company.hasMany(ExamType, { foreignKey: 'companyId', as: 'examTypes' });

// === ASSOCIAÇÕES PCMSO SECTOR EXAMS ===
// PCMSOSectorExam → PCMSO (N:1)
PCMSOSectorExam.belongsTo(PCMSO, { foreignKey: 'pcmsoId', as: 'pcmso' });
PCMSO.hasMany(PCMSOSectorExam, { foreignKey: 'pcmsoId', as: 'sectorExams' });

// PCMSOSectorExam → Sector (N:1)
PCMSOSectorExam.belongsTo(Sector, { foreignKey: 'sectorId', as: 'sector' });
Sector.hasMany(PCMSOSectorExam, { foreignKey: 'sectorId', as: 'pcmsoExams' });

// PCMSOSectorExam → ExamType (N:1)
PCMSOSectorExam.belongsTo(ExamType, { foreignKey: 'examTypeId', as: 'examType' });
ExamType.hasMany(PCMSOSectorExam, { foreignKey: 'examTypeId', as: 'sectorExams' });

// === ASSOCIAÇÕES PCMSO FUNCTION EXAMS ===
// PCMSOFunctionExam → PCMSO (N:1)
PCMSOFunctionExam.belongsTo(PCMSO, { foreignKey: 'pcmsoId', as: 'pcmso' });
PCMSO.hasMany(PCMSOFunctionExam, { foreignKey: 'pcmsoId', as: 'functionExams' });

// PCMSOFunctionExam → Function (N:1)
PCMSOFunctionExam.belongsTo(Function, { foreignKey: 'functionId', as: 'function' });
Function.hasMany(PCMSOFunctionExam, { foreignKey: 'functionId', as: 'pcmsoExams' });

// PCMSOFunctionExam → ExamType (N:1)
PCMSOFunctionExam.belongsTo(ExamType, { foreignKey: 'examTypeId', as: 'examType' });
ExamType.hasMany(PCMSOFunctionExam, { foreignKey: 'examTypeId', as: 'functionExams' });

// PCMSO → Unit (N:1) - Herdado do PGR
PCMSO.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });
Unit.hasMany(PCMSO, { foreignKey: 'unitId', as: 'pcmsos' });

// === ASSOCIAÇÕES ASO ===
// ASO → Employee (N:1)
ASO.belongsTo(Employee, { foreignKey: 'employeeId', as: 'employee' });
Employee.hasMany(ASO, { foreignKey: 'employeeId', as: 'asos' });

// ASO → Company (N:1)
ASO.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });
Company.hasMany(ASO, { foreignKey: 'companyId', as: 'asos' });

// ASO → Unit (N:1)
ASO.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });
Unit.hasMany(ASO, { foreignKey: 'unitId', as: 'asos' });

// ASO → User (N:1) - Criado por
ASO.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
User.hasMany(ASO, { foreignKey: 'createdBy', as: 'createdAsos' });

// === ASSOCIAÇÕES ASO EXAMS ===
// ASOExam → ASO (N:1)
ASOExam.belongsTo(ASO, { foreignKey: 'asoId', as: 'aso' });
ASO.hasMany(ASOExam, { foreignKey: 'asoId', as: 'exams' });

// ASOExam → ExamType (N:1)
ASOExam.belongsTo(ExamType, { foreignKey: 'examTypeId', as: 'examType' });
ExamType.hasMany(ASOExam, { foreignKey: 'examTypeId', as: 'asoExams' });

// Export models and sequelize instance
module.exports = {
  sequelize,
  Sequelize,
  User,
  Company,
  Unit,
  Employee,
  Equipment,
  EquipmentDelivery,
  Alert,
  EmployeeHistory,
  EmployeeEvent,

  AuditLog,
  Function,
  FunctionEquipment,
  Sector,
  // NOVOS MODELOS DE TREINAMENTO
  Training,
  TrainingDelivery,
  TrainingAlert,
  FunctionTraining,
  // MODELO DE CONFIRMAÇÃO DIGITAL
  DigitalConfirmation,
  // MODELO DE CONFIGURAÇÕES DE USUÁRIO
  UserSettings,
  // MODELO PARA SISTEMA DE AUXILIARES
  AuxiliarUnitAccess,
  // MODELO PARA GESTÃO DE CHAVES DE SEGURANÇA
  KeyRotation,
  // MODELO PARA CERTIFICADOS CAEPI
  CaepiCertificado,
  // MODELOS PARA SISTEMA PGR
  Risk,
  PGR,
  PGRFunction,
  PGRRisk,
  PGREquipment,
  // MODELOS PARA SISTEMA PCMSO
  PCMSO,
  ExamType,
  PCMSOSectorExam,
  PCMSOFunctionExam,
  // MODELOS PARA SISTEMA ASO
  ASO,
  ASOExam
};