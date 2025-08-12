const { sequelize } = require('../src/models');

async function addRenewalFields() {
  try {
    console.log('🔄 Iniciando adição dos campos de renovação...');

    // Verificar se os campos já existem
    const [results] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'TrainingDeliveries' 
      AND column_name IN ('renewedByDeliveryId', 'renewsDeliveryId', 'isRenewal', 'renewalNotes');
    `);

    if (results.length > 0) {
      console.log('⚠️ Campos de renovação já existem. Pulando migração.');
      return;
    }

    console.log('📊 Adicionando campos de renovação...');

    // Adicionar novos campos
    await sequelize.query(`
      ALTER TABLE "TrainingDeliveries" 
      ADD COLUMN "renewedByDeliveryId" UUID NULL,
      ADD COLUMN "renewsDeliveryId" UUID NULL,
      ADD COLUMN "isRenewal" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN "renewalNotes" TEXT NULL;
    `);

    console.log('✅ Campos adicionados com sucesso');

    // Adicionar foreign keys
    console.log('🔗 Adicionando foreign keys...');
    
    await sequelize.query(`
      ALTER TABLE "TrainingDeliveries" 
      ADD CONSTRAINT "fk_training_delivery_renewed_by" 
      FOREIGN KEY ("renewedByDeliveryId") 
      REFERENCES "TrainingDeliveries"("id") 
      ON UPDATE CASCADE ON DELETE SET NULL;
    `);

    await sequelize.query(`
      ALTER TABLE "TrainingDeliveries" 
      ADD CONSTRAINT "fk_training_delivery_renews" 
      FOREIGN KEY ("renewsDeliveryId") 
      REFERENCES "TrainingDeliveries"("id") 
      ON UPDATE CASCADE ON DELETE SET NULL;
    `);

    console.log('✅ Foreign keys adicionadas');

    // Atualizar ENUM do status
    console.log('📝 Atualizando ENUM de status...');

    // Verificar se o valor 'renovado' já existe no ENUM
    const [enumValues] = await sequelize.query(`
      SELECT unnest(enum_range(NULL::"TrainingDeliveries_status_check")) as enum_value;
    `);

    const hasRenovado = enumValues.some(row => row.enum_value === 'renovado');

    if (!hasRenovado) {
      // Adicionar 'renovado' ao ENUM existente
      await sequelize.query(`
        ALTER TYPE "TrainingDeliveries_status_check" ADD VALUE 'renovado';
      `);
      console.log('✅ Valor "renovado" adicionado ao ENUM');
    } else {
      console.log('⚠️ Valor "renovado" já existe no ENUM');
    }

    console.log('✅ ENUM atualizado');

    // Criar índices
    console.log('📊 Criando índices...');
    
    await sequelize.query(`
      CREATE INDEX "training_delivery_renewed_by_idx" ON "TrainingDeliveries" ("renewedByDeliveryId");
    `);

    await sequelize.query(`
      CREATE INDEX "training_delivery_renews_idx" ON "TrainingDeliveries" ("renewsDeliveryId");
    `);

    await sequelize.query(`
      CREATE INDEX "training_delivery_is_renewal_idx" ON "TrainingDeliveries" ("isRenewal");
    `);

    await sequelize.query(`
      CREATE INDEX "training_delivery_employee_training_renewal_idx" 
      ON "TrainingDeliveries" ("EmployeeId", "TrainingId", "isRenewal");
    `);

    console.log('✅ Índices criados');

    console.log('🎉 Migração de campos de renovação concluída com sucesso!');

  } catch (error) {
    console.error('❌ Erro na migração:', error);
    throw error;
  } finally {
    await sequelize.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  addRenewalFields()
    .then(() => {
      console.log('✅ Script concluído');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Script falhou:', error);
      process.exit(1);
    });
}

module.exports = addRenewalFields;
