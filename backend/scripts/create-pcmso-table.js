const { sequelize } = require('../src/models');

async function createPCMSOTable() {
  try {
    console.log('🔧 Criando tabela PCMSOs...');

    // Verificar se a tabela já existe
    const [results] = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'PCMSOs'
    `);

    if (results.length > 0) {
      console.log('✅ Tabela PCMSOs já existe');
      return;
    }

    // Criar tabela PCMSOs
    await sequelize.query(`
      CREATE TABLE "PCMSOs" (
        "id" SERIAL PRIMARY KEY,
        "identificador" VARCHAR(20) NOT NULL UNIQUE,
        "pgrId" INTEGER NOT NULL REFERENCES "PGRs"("id") ON UPDATE CASCADE ON DELETE CASCADE,
        "companyId" UUID NOT NULL,
        "unitId" UUID,
        "dataElaboracao" TIMESTAMP WITH TIME ZONE NOT NULL,
        "dataValidade" TIMESTAMP WITH TIME ZONE NOT NULL,
        "responsavelTecnico" VARCHAR(255) NOT NULL,
        "cargoResponsavel" VARCHAR(255) NOT NULL,
        "crmResponsavel" VARCHAR(20),
        "documentoPath" VARCHAR(255),
        "documentoNome" VARCHAR(255),
        "observacoes" TEXT,
        "dataProximaRevisao" TIMESTAMP WITH TIME ZONE,
        "status" VARCHAR(255) CHECK ("status" IN ('ativo', 'vencendo', 'vencido')) DEFAULT 'ativo',
        "totalColaboradores" INTEGER DEFAULT 0,
        "periodicidadeExames" VARCHAR(255) CHECK ("periodicidadeExames" IN ('anual', 'semestral', 'bienal')) DEFAULT 'anual',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Criar índices
    await sequelize.query(`
      CREATE UNIQUE INDEX "pcmso_identificador_unique" ON "PCMSOs" ("identificador");
    `);

    await sequelize.query(`
      CREATE UNIQUE INDEX "pcmso_pgr_id_unique" ON "PCMSOs" ("pgrId");
    `);

    await sequelize.query(`
      CREATE INDEX "pcmso_company_id_index" ON "PCMSOs" ("companyId");
    `);

    await sequelize.query(`
      CREATE INDEX "pcmso_status_index" ON "PCMSOs" ("status");
    `);

    await sequelize.query(`
      CREATE INDEX "pcmso_data_validade_index" ON "PCMSOs" ("dataValidade");
    `);

    await sequelize.query(`
      CREATE INDEX "pcmso_data_elaboracao_index" ON "PCMSOs" ("dataElaboracao");
    `);

    // Marcar migration como executada
    await sequelize.query(`
      INSERT INTO "SequelizeMeta" ("name") VALUES ('20250828000001-create-pcmso.js');
    `);

    console.log('✅ Tabela PCMSOs criada com sucesso!');
    console.log('✅ Índices criados com sucesso!');
    console.log('✅ Migration marcada como executada!');

  } catch (error) {
    console.error('❌ Erro ao criar tabela PCMSOs:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  createPCMSOTable()
    .then(() => {
      console.log('🎉 Script executado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro no script:', error);
      process.exit(1);
    });
}

module.exports = createPCMSOTable;
