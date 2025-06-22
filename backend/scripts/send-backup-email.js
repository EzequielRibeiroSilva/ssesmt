#!/usr/bin/env node

/**
 * Script para envio manual de backup por email
 * Uso: npm run backup:sendemail
 */

require('dotenv').config();
const backupService = require('../src/services/backup.service');
const backupEmailService = require('../src/services/backupEmail.service');
const recoveryService = require('../src/services/recovery.service');

async function sendBackupEmail() {
  try {
    console.log('🚀 Iniciando envio de backup por email...');

    // Garantir que o serviço de email está inicializado
    await backupEmailService.initialize();

    // Verificar se há backups disponíveis
    const backupList = await backupService.listBackupsForAPI(1, 10);
    const backups = backupList.data;

    console.log(`📋 Encontrados ${backups ? backups.length : 0} backups`);

    if (!backups || backups.length === 0) {
      console.log('📦 Nenhum backup encontrado. Criando novo backup...');
      
      // Criar novo backup
      const result = await backupService.createFullBackup('manual-email');
      
      console.log(`✅ Backup criado: ${result.backupId}`);
      
      // Enviar por email
      const emailSent = await backupEmailService.sendBackupEmail({
        backupId: result.backupId,
        filename: result.filename,
        filePath: result.filePath,
        size: result.size,
        createdAt: new Date()
      });

      if (emailSent) {
        console.log('✅ Backup enviado por email com sucesso!');
      } else {
        console.error('❌ Falha ao enviar backup por email');
        process.exit(1);
      }
    } else {
      // Usar o backup mais recente
      const latestBackup = backups[0];

      if (!latestBackup || !latestBackup.backupId) {
        console.error('❌ Backup mais recente não tem backupId válido:', latestBackup);
        process.exit(1);
      }

      console.log(`📧 Enviando backup mais recente: ${latestBackup.backupId}`);

      // Construir dados do backup para email
      const path = require('path');
      const fs = require('fs');
      const backupDir = path.join(__dirname, '..', 'backups');
      const sqlFile = path.join(backupDir, latestBackup.backupId + '.sql');

      let fileSize = 0;
      if (fs.existsSync(sqlFile)) {
        const stats = fs.statSync(sqlFile);
        fileSize = stats.size;
        console.log(`📁 Arquivo encontrado: ${sqlFile} (${fileSize} bytes)`);
      } else {
        console.log(`⚠️ Arquivo SQL não encontrado: ${sqlFile}`);
      }

      const emailSent = await backupEmailService.sendBackupEmail({
        backupId: latestBackup.backupId,
        filename: latestBackup.backupId + '.sql',
        filePath: sqlFile,
        size: fileSize,
        createdAt: new Date(latestBackup.timestamp)
      });

      if (emailSent) {
        console.log('✅ Backup enviado por email com sucesso!');
      } else {
        console.error('❌ Falha ao enviar backup por email');
        process.exit(1);
      }
    }

    // Mostrar status do serviço
    const status = backupEmailService.getStatus();
    console.log('\n📊 Status do serviço de email:');
    console.log(`   Configurado: ${status.configured ? '✅' : '❌'}`);
    console.log(`   Destinatários: ${status.recipients}`);
    if (status.configured) {
      console.log(`   Lista: ${status.recipientsList.join(', ')}`);
    }

  } catch (error) {
    console.error('❌ Erro ao enviar backup por email:', error);
    
    // Tentar enviar notificação de erro
    try {
      await backupEmailService.sendBackupErrorNotification(error);
      console.log('📧 Notificação de erro enviada');
    } catch (notificationError) {
      console.error('❌ Erro ao enviar notificação de erro:', notificationError);
    }
    
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  sendBackupEmail();
}

module.exports = sendBackupEmail;
