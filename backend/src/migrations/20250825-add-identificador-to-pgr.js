'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Adicionar coluna identificador
    await queryInterface.addColumn('PGRs', 'identificador', {
      type: Sequelize.STRING(20),
      allowNull: true, // Temporariamente nullable para PGRs existentes
      unique: false, // Temporariamente não único
      comment: 'Identificador único do PGR (ex: PGR-2025-001)'
    });

    // Gerar identificadores para PGRs existentes
    const [pgrs] = await queryInterface.sequelize.query(
      'SELECT id, "companyId", "createdAt" FROM "PGRs" WHERE identificador IS NULL ORDER BY "companyId", "createdAt"'
    );

    if (pgrs.length > 0) {
      console.log(`🔄 Gerando identificadores para ${pgrs.length} PGRs existentes...`);
      
      const updates = [];
      const companyCounters = {};

      for (const pgr of pgrs) {
        const year = new Date(pgr.createdAt).getFullYear();
        const companyKey = `${pgr.companyId}-${year}`;
        
        if (!companyCounters[companyKey]) {
          companyCounters[companyKey] = 1;
        } else {
          companyCounters[companyKey]++;
        }
        
        const number = companyCounters[companyKey].toString().padStart(3, '0');
        const identificador = `PGR-${year}-${number}`;
        
        updates.push(
          queryInterface.sequelize.query(
            'UPDATE "PGRs" SET identificador = :identificador WHERE id = :id',
            {
              replacements: { identificador, id: pgr.id }
            }
          )
        );
      }

      await Promise.all(updates);
      console.log('✅ Identificadores gerados com sucesso!');
    }

    // Agora tornar a coluna obrigatória e única
    await queryInterface.changeColumn('PGRs', 'identificador', {
      type: Sequelize.STRING(20),
      allowNull: false,
      unique: true,
      comment: 'Identificador único do PGR (ex: PGR-2025-001)'
    });

    // Adicionar índice único
    await queryInterface.addIndex('PGRs', ['identificador'], {
      unique: true,
      name: 'pgrs_identificador_unique'
    });

    console.log('✅ Migration concluída: Campo identificador adicionado aos PGRs');
  },

  async down(queryInterface, Sequelize) {
    // Remover índice
    await queryInterface.removeIndex('PGRs', 'pgrs_identificador_unique');
    
    // Remover coluna
    await queryInterface.removeColumn('PGRs', 'identificador');
    
    console.log('✅ Migration revertida: Campo identificador removido dos PGRs');
  }
};
