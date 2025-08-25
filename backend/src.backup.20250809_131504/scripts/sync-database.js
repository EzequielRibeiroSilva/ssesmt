const { sequelize, Equipment } = require('../models');

async function syncDatabase() {
  try {
    console.log('Conectando ao banco de dados...');
    await sequelize.authenticate();
    console.log('Conexão estabelecida com sucesso.');

    console.log('Sincronizando modelo Equipment...');
    await Equipment.sync({ alter: true });
    console.log('Tabela Equipment sincronizada com sucesso.');

    console.log('Verificando se a tabela foi criada...');
    const tableExists = await sequelize.getQueryInterface().showAllTables();
    console.log('Tabelas existentes:', tableExists);

    console.log('Sincronização concluída com sucesso!');
    process.exit(0);
  } catch (error) {
    console.error('Erro durante a sincronização:', error);
    process.exit(1);
  }
}

syncDatabase();
