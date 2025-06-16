const fs = require('fs').promises;
const path = require('path');
const { sequelize } = require('../src/models');

async function emergencyRestore() {
  try {
    console.log('🚨 INICIANDO RESTAURAÇÃO DE EMERGÊNCIA DOS DADOS');
    console.log('================================================');

    // Verificar se o banco está vazio (PostgreSQL)
    const tables = await sequelize.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
    `, {
      type: sequelize.QueryTypes.SELECT
    });

    console.log(`📊 Tabelas encontradas: ${tables.length}`);

    if (tables.length === 0) {
      console.log('🔧 Banco vazio detectado. Executando migrations...');

      // Executar migrations
      const { exec } = require('child_process');
      await new Promise((resolve, reject) => {
        exec('npm run migrate', { cwd: path.join(__dirname, '..') }, (error, stdout, stderr) => {
          if (error) {
            console.error('❌ Erro ao executar migrations:', error);
            reject(error);
          } else {
            console.log('✅ Migrations executadas com sucesso');
            resolve();
          }
        });
      });
    }

    // Buscar backup mais recente
    const backupsDir = path.join(__dirname, '../backups');
    const backupFiles = await fs.readdir(backupsDir);
    
    const jsonBackups = backupFiles
      .filter(file => file.endsWith('.json'))
      .sort()
      .reverse();

    if (jsonBackups.length === 0) {
      throw new Error('Nenhum backup JSON encontrado!');
    }

    const latestBackup = jsonBackups[0];
    console.log(`📁 Usando backup: ${latestBackup}`);

    // Carregar dados do backup
    const backupPath = path.join(backupsDir, latestBackup);
    const backupData = JSON.parse(await fs.readFile(backupPath, 'utf8'));

    console.log(`📊 Total de registros no backup: ${backupData.metadata.totalRecords}`);

    // Importar modelos
    const {
      User,
      Company,
      Unit,
      Employee,
      Equipment,
      EquipmentDelivery,
      Function,
      Training,
      TrainingDelivery,
      DigitalConfirmation,
      Alert,
      AuditLog
    } = require('../src/models');

    // Desabilitar verificações de chave estrangeira temporariamente (PostgreSQL)
    await sequelize.query('SET session_replication_role = replica');

    let restored = 0;

    // Restaurar usuários
    if (backupData.data.users) {
      console.log(`👥 Restaurando ${backupData.data.users.length} usuários...`);
      for (const userData of backupData.data.users) {
        try {
          // Remover dados da empresa para evitar conflitos
          const { Company: companyData, ...userDataClean } = userData;
          
          await User.upsert(userDataClean, {
            updateOnDuplicate: ['name', 'phone', 'address', 'status', 'updatedAt']
          });
          restored++;
        } catch (error) {
          console.warn(`⚠️  Erro ao restaurar usuário ${userData.email}:`, error.message);
        }
      }
    }

    // Restaurar empresas
    if (backupData.data.companies) {
      console.log(`🏢 Restaurando ${backupData.data.companies.length} empresas...`);
      for (const companyData of backupData.data.companies) {
        try {
          // Remover unidades para processar separadamente
          const { units, ...companyDataClean } = companyData;
          
          await Company.upsert(companyDataClean, {
            updateOnDuplicate: ['name', 'status', 'updatedAt']
          });
          restored++;

          // Restaurar unidades da empresa
          if (units && units.length > 0) {
            console.log(`🏭 Restaurando ${units.length} unidades da empresa ${companyData.name}...`);
            for (const unitData of units) {
              try {
                await Unit.upsert(unitData, {
                  updateOnDuplicate: ['name', 'address', 'phone', 'email', 'status', 'updatedAt']
                });
                restored++;
              } catch (error) {
                console.warn(`⚠️  Erro ao restaurar unidade ${unitData.name}:`, error.message);
              }
            }
          }
        } catch (error) {
          console.warn(`⚠️  Erro ao restaurar empresa ${companyData.name}:`, error.message);
        }
      }
    }

    // Restaurar funcionários
    if (backupData.data.employees) {
      console.log(`👷 Restaurando ${backupData.data.employees.length} funcionários...`);
      for (const employeeData of backupData.data.employees) {
        try {
          await Employee.upsert(employeeData, {
            updateOnDuplicate: ['name', 'setor', 'funcao', 'status', 'updatedAt']
          });
          restored++;
        } catch (error) {
          console.warn(`⚠️  Erro ao restaurar funcionário ${employeeData.name}:`, error.message);
        }
      }
    }

    // Restaurar equipamentos
    if (backupData.data.equipment) {
      console.log(`🦺 Restaurando ${backupData.data.equipment.length} equipamentos...`);
      for (const equipmentData of backupData.data.equipment) {
        try {
          await Equipment.upsert(equipmentData, {
            updateOnDuplicate: ['description', 'ca', 'protectionType', 'updatedAt']
          });
          restored++;
        } catch (error) {
          console.warn(`⚠️  Erro ao restaurar equipamento ${equipmentData.description}:`, error.message);
        }
      }
    }

    // Restaurar entregas de EPI
    if (backupData.data.equipmentDeliveries) {
      console.log(`📦 Restaurando ${backupData.data.equipmentDeliveries.length} entregas de EPI...`);
      for (const deliveryData of backupData.data.equipmentDeliveries) {
        try {
          await EquipmentDelivery.upsert(deliveryData, {
            updateOnDuplicate: ['quantity', 'deliveryDate', 'returnDate', 'status', 'updatedAt']
          });
          restored++;
        } catch (error) {
          console.warn(`⚠️  Erro ao restaurar entrega de EPI:`, error.message);
        }
      }
    }

    // Reabilitar verificações de chave estrangeira (PostgreSQL)
    await sequelize.query('SET session_replication_role = DEFAULT');

    console.log('');
    console.log('🎉 RESTAURAÇÃO CONCLUÍDA COM SUCESSO!');
    console.log('====================================');
    console.log(`✅ Total de registros restaurados: ${restored}`);
    console.log(`📁 Backup usado: ${latestBackup}`);
    console.log(`⏰ Data do backup: ${backupData.metadata.timestamp}`);
    console.log('');
    console.log('🔐 CREDENCIAIS DE ACESSO:');
    console.log('========================');
    console.log('👤 Usuário principal: behringer@example.com');
    console.log('🔑 Senha: (sua senha original)');
    console.log('');
    console.log('👤 Admin backup: eumandoadmin@ssesmt.com');
    console.log('🔑 Senha: Qw{3}c4nQuiel8bB');
    console.log('');
    console.log('🚀 Agora você pode iniciar a aplicação normalmente!');

  } catch (error) {
    console.error('❌ ERRO CRÍTICO NA RESTAURAÇÃO:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  emergencyRestore()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('❌ Falha na restauração:', error);
      process.exit(1);
    });
}

module.exports = { emergencyRestore };
