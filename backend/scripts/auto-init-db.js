/**
 * Script de Inicialização Automática do Banco de Dados
 * Executa automaticamente na primeira inicialização do sistema
 */

const { sequelize } = require('../src/models');
const { QueryTypes } = require('sequelize');

async function autoInitializeDatabase() {
  try {
    // Verificar se a inicialização automática está habilitada
    const autoInitEnabled = process.env.AUTO_INIT_DB !== 'false';

    if (!autoInitEnabled) {
      console.log('⏭️  [AUTO-INIT] Inicialização automática desabilitada (AUTO_INIT_DB=false)');
      return false;
    }

    console.log('🔍 [AUTO-INIT] Verificando estrutura do banco de dados...');
    
    // Verificar se a tabela Users existe
    const tables = await sequelize.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'Users'",
      { type: QueryTypes.SELECT }
    );

    if (tables.length === 0) {
      console.log('📋 [AUTO-INIT] Tabelas não encontradas. Executando inicialização...');
      
      // Importar e executar o script de inicialização segura
      const safeInitDb = require('./safe-init-db');
      
      // Se o script exporta uma função, executá-la
      if (typeof safeInitDb === 'function') {
        await safeInitDb();
      } else {
        // Caso contrário, executar o script diretamente
        const { execSync } = require('child_process');
        const path = require('path');
        const scriptPath = path.join(__dirname, 'safe-init-db.js');
        
        execSync(`node "${scriptPath}"`, { 
          stdio: 'inherit',
          cwd: path.join(__dirname, '..')
        });
      }
      
      console.log('✅ [AUTO-INIT] Banco de dados inicializado com sucesso!');
      return true;
    } else {
      console.log('✅ [AUTO-INIT] Estrutura do banco de dados já existe.');
      return false;
    }
  } catch (error) {
    console.error('❌ [AUTO-INIT] Erro na inicialização automática:', error.message);
    console.log('⚠️  [AUTO-INIT] Sistema continuará sem inicialização automática.');
    console.log('💡 [AUTO-INIT] Execute manualmente: npm run db:init');
    return false;
  }
}

// Verificar se está sendo executado diretamente
if (require.main === module) {
  autoInitializeDatabase()
    .then((initialized) => {
      if (initialized) {
        console.log('🎉 [AUTO-INIT] Inicialização automática concluída!');
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 [AUTO-INIT] Falha na inicialização:', error);
      process.exit(1);
    });
}

module.exports = autoInitializeDatabase;
