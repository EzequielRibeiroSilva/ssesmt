const { sequelize } = require('../src/models');

async function runTrainingMigrations() {
  try {
    console.log('🔄 Iniciando criação das tabelas de treinamento...');

    // 1. Criar tabela Trainings
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "Trainings" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(255) NOT NULL,
        "description" TEXT,
        "category" VARCHAR(50) NOT NULL DEFAULT 'EPI' CHECK ("category" IN ('EPI', 'SEGURANCA', 'SAUDE', 'AMBIENTAL', 'OPERACIONAL', 'OUTROS')),
        "defaultValidityMonths" INTEGER NOT NULL DEFAULT 12,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "CompanyId" UUID NOT NULL REFERENCES "Companies"("id") ON DELETE CASCADE,
        "requiresCertificate" BOOLEAN NOT NULL DEFAULT true,
        "requiresSignature" BOOLEAN NOT NULL DEFAULT true,
        "normativeReference" VARCHAR(255),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    // 2. Criar índices para Trainings
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS "trainings_company_id_idx" ON "Trainings" ("CompanyId");
      CREATE INDEX IF NOT EXISTS "trainings_category_idx" ON "Trainings" ("category");
      CREATE INDEX IF NOT EXISTS "trainings_is_active_idx" ON "Trainings" ("isActive");
      CREATE INDEX IF NOT EXISTS "training_company_active_idx" ON "Trainings" ("CompanyId", "isActive");
    `);

    console.log('✅ Tabela Trainings criada');

    // 3. Criar tabela TrainingDeliveries
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "TrainingDeliveries" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "EmployeeId" UUID NOT NULL REFERENCES "Employees"("id") ON DELETE CASCADE,
        "TrainingId" UUID NOT NULL REFERENCES "Trainings"("id") ON DELETE CASCADE,
        "trainingDate" TIMESTAMP WITH TIME ZONE NOT NULL,
        "instructorName" VARCHAR(255) NOT NULL,
        "instructorEntity" VARCHAR(255),
        "certificateFile" VARCHAR(500),
        "certificateOriginalName" VARCHAR(255),
        "validityMonths" INTEGER NOT NULL,
        "expirationDate" TIMESTAMP WITH TIME ZONE NOT NULL,
        "nextTrainingDate" TIMESTAMP WITH TIME ZONE,
        "employeeSignature" TEXT,
        "employeeConfirmation" BOOLEAN NOT NULL DEFAULT false,
        "confirmationDate" TIMESTAMP WITH TIME ZONE,
        "status" VARCHAR(50) NOT NULL DEFAULT 'ativo' CHECK ("status" IN ('ativo', 'vencido', 'cancelado')),
        "registeredBy" UUID NOT NULL REFERENCES "Users"("id"),
        "notes" TEXT,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    // 4. Criar índices para TrainingDeliveries
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS "training_deliveries_employee_id_idx" ON "TrainingDeliveries" ("EmployeeId");
      CREATE INDEX IF NOT EXISTS "training_deliveries_training_id_idx" ON "TrainingDeliveries" ("TrainingId");
      CREATE INDEX IF NOT EXISTS "training_deliveries_training_date_idx" ON "TrainingDeliveries" ("trainingDate");
      CREATE INDEX IF NOT EXISTS "training_deliveries_expiration_date_idx" ON "TrainingDeliveries" ("expirationDate");
      CREATE INDEX IF NOT EXISTS "training_deliveries_status_idx" ON "TrainingDeliveries" ("status");
      CREATE INDEX IF NOT EXISTS "training_delivery_employee_date_idx" ON "TrainingDeliveries" ("EmployeeId", "trainingDate");
      CREATE INDEX IF NOT EXISTS "training_delivery_status_expiration_idx" ON "TrainingDeliveries" ("status", "expirationDate");
    `);

    console.log('✅ Tabela TrainingDeliveries criada');

    // 5. Criar tabela TrainingAlerts
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "TrainingAlerts" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "EmployeeId" UUID NOT NULL REFERENCES "Employees"("id") ON DELETE CASCADE,
        "TrainingDeliveryId" UUID NOT NULL REFERENCES "TrainingDeliveries"("id") ON DELETE CASCADE,
        "type" VARCHAR(50) NOT NULL CHECK ("type" IN ('renewal', 'expired')),
        "dueDate" TIMESTAMP WITH TIME ZONE NOT NULL,
        "message" TEXT NOT NULL,
        "status" VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'resolved')),
        "resolvedAt" TIMESTAMP WITH TIME ZONE,
        "resolvedBy" UUID REFERENCES "Users"("id"),
        "priority" VARCHAR(50) NOT NULL DEFAULT 'medium' CHECK ("priority" IN ('low', 'medium', 'high', 'critical')),
        "daysUntilDue" INTEGER,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    // 6. Criar índices para TrainingAlerts
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS "training_alerts_employee_id_idx" ON "TrainingAlerts" ("EmployeeId");
      CREATE INDEX IF NOT EXISTS "training_alerts_training_delivery_id_idx" ON "TrainingAlerts" ("TrainingDeliveryId");
      CREATE INDEX IF NOT EXISTS "training_alerts_type_idx" ON "TrainingAlerts" ("type");
      CREATE INDEX IF NOT EXISTS "training_alerts_due_date_idx" ON "TrainingAlerts" ("dueDate");
      CREATE INDEX IF NOT EXISTS "training_alerts_status_idx" ON "TrainingAlerts" ("status");
      CREATE INDEX IF NOT EXISTS "training_alerts_priority_idx" ON "TrainingAlerts" ("priority");
      CREATE INDEX IF NOT EXISTS "training_alert_status_due_idx" ON "TrainingAlerts" ("status", "dueDate");
      CREATE INDEX IF NOT EXISTS "training_alert_employee_status_idx" ON "TrainingAlerts" ("EmployeeId", "status");
    `);

    console.log('✅ Tabela TrainingAlerts criada');

    // 7. Criar tabela FunctionTrainings
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS "FunctionTrainings" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "functionId" UUID NOT NULL REFERENCES "Functions"("id") ON DELETE CASCADE,
        "trainingId" UUID NOT NULL REFERENCES "Trainings"("id") ON DELETE CASCADE,
        "mandatory" BOOLEAN NOT NULL DEFAULT true,
        "priority" INTEGER NOT NULL DEFAULT 1,
        "validityOverride" INTEGER,
        "notes" TEXT,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        UNIQUE("functionId", "trainingId")
      );
    `);

    // 8. Criar índices para FunctionTrainings
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS "function_trainings_function_id_idx" ON "FunctionTrainings" ("functionId");
      CREATE INDEX IF NOT EXISTS "function_trainings_training_id_idx" ON "FunctionTrainings" ("trainingId");
      CREATE INDEX IF NOT EXISTS "function_trainings_mandatory_idx" ON "FunctionTrainings" ("mandatory");
      CREATE INDEX IF NOT EXISTS "function_trainings_priority_idx" ON "FunctionTrainings" ("priority");
      CREATE INDEX IF NOT EXISTS "function_trainings_is_active_idx" ON "FunctionTrainings" ("isActive");
      CREATE INDEX IF NOT EXISTS "function_training_active_priority_idx" ON "FunctionTrainings" ("functionId", "isActive", "priority");
    `);

    console.log('✅ Tabela FunctionTrainings criada');

    console.log('🎉 Todas as tabelas de treinamento foram criadas com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro ao criar tabelas:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  runTrainingMigrations()
    .then(() => {
      console.log('✅ Migração concluída');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Erro na migração:', error);
      process.exit(1);
    });
}

module.exports = runTrainingMigrations;
