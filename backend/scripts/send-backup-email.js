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

    // Verificar se há backups disponíveis
    const backups = await recoveryService.listAvailableBackups();
    
    if (backups.length === 0) {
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
      console.log(`📧 Enviando backup mais recente: ${latestBackup.backupId}`);
      
      const emailSent = await backupEmailService.sendBackupEmail({
        backupId: latestBackup.backupId,
        filename: latestBackup.filename,
        filePath: latestBackup.filePath,
        size: latestBackup.size,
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
