const { sequelize } = require('../models');

async function createEnhancedSignatureTable() {
  try {
    console.log('🔧 Criando tabela EnhancedSignatures...');

    // SQL para criar a tabela
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS "EnhancedSignatures" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "document_id" UUID NOT NULL REFERENCES "EquipmentDeliveries"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "employee_id" UUID NOT NULL REFERENCES "Employees"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        "signature_image" TEXT NOT NULL,
        "signature_type" VARCHAR(255) NOT NULL DEFAULT 'delivery' CHECK ("signature_type" IN ('delivery', 'return', 'training', 'incident')),
        "timestamp_data" JSONB NOT NULL,
        "geolocation_data" JSONB,
        "context_metadata" JSONB NOT NULL,
        "integrity_data" JSONB NOT NULL,
        "verification_count" INTEGER NOT NULL DEFAULT 0,
        "last_verification" TIMESTAMP WITH TIME ZONE,
        "status" VARCHAR(255) NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'verified', 'tampered', 'suspicious')),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `;

    await sequelize.query(createTableSQL);
    console.log('✅ Tabela EnhancedSignatures criada com sucesso');

    // Criar índices
    const indices = [
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_document" ON "EnhancedSignatures" ("document_id");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_user" ON "EnhancedSignatures" ("user_id");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_employee" ON "EnhancedSignatures" ("employee_id");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_timestamp_gin" ON "EnhancedSignatures" USING gin ("timestamp_data");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_geolocation_gin" ON "EnhancedSignatures" USING gin ("geolocation_data");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_integrity_gin" ON "EnhancedSignatures" USING gin ("integrity_data");',
      'CREATE INDEX IF NOT EXISTS "idx_enhanced_signatures_status_created" ON "EnhancedSignatures" ("status", "created_at");'
    ];

    for (const indexSQL of indices) {
      await sequelize.query(indexSQL);
    }

    console.log('✅ Índices criados com sucesso');

    // Verificar se a tabela foi criada
    const [results] = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'EnhancedSignatures'
    `);

    if (results.length > 0) {
      console.log('✅ Verificação: Tabela EnhancedSignatures existe no banco');
    } else {
      console.log('❌ Erro: Tabela não foi criada');
    }

  } catch (error) {
    console.error('❌ Erro ao criar tabela:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  createEnhancedSignatureTable()
    .then(() => {
      console.log('🎉 Script executado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Falha na execução:', error);
      process.exit(1);
    });
}

module.exports = createEnhancedSignatureTable;
