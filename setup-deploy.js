#!/usr/bin/env node

/**
 * Script de Setup - Configura ferramentas de deploy
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Cores para console
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

const log = {
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    success: (msg) => console.log(`${colors.green}✅${colors.reset} ${msg}`),
    error: (msg) => console.log(`${colors.red}❌${colors.reset} ${msg}`),
    warning: (msg) => console.log(`${colors.yellow}⚠️${colors.reset} ${msg}`),
    step: (msg) => console.log(`${colors.cyan}🔄${colors.reset} ${msg}`)
};

// Configurações do servidor
const SERVER_CONFIG = {
    host: '147.93.146.61',
    user: 'root',
    password: '7Wyr1Tb6wAa'
};

// Função para executar comando
function executeCommand(command, args = [], options = {}) {
    return new Promise((resolve, reject) => {
        const process = spawn(command, args, {
            stdio: 'inherit',
            ...options
        });
        
        process.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`Comando falhou com código ${code}`));
            }
        });
        
        process.on('error', reject);
    });
}

// Função para enviar arquivo via SCP
async function uploadFile(localFile, remotePath) {
    const isWindows = process.platform === 'win32';
    
    if (isWindows) {
        // Usar pscp do PuTTY
        await executeCommand('C:\\Program Files\\PuTTY\\pscp.exe', [
            '-pw', SERVER_CONFIG.password,
            localFile,
            `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}:${remotePath}`
        ]);
    } else {
        // Linux/Mac - usar scp com sshpass
        await executeCommand('sshpass', [
            '-p', SERVER_CONFIG.password,
            'scp',
            '-o', 'StrictHostKeyChecking=no',
            localFile,
            `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}:${remotePath}`
        ]);
    }
}

// Função para executar comando SSH
async function executeSSH(command) {
    const isWindows = process.platform === 'win32';
    
    if (isWindows) {
        await executeCommand('C:\\Program Files\\PuTTY\\plink.exe', [
            '-ssh',
            `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}`,
            '-pw', SERVER_CONFIG.password,
            '-batch',
            command
        ]);
    } else {
        await executeCommand('sshpass', [
            '-p', SERVER_CONFIG.password,
            'ssh',
            '-o', 'StrictHostKeyChecking=no',
            `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}`,
            command
        ]);
    }
}

// Função principal de setup
async function setup() {
    try {
        console.log(`${colors.cyan}
╔══════════════════════════════════════╗
║        SSESMT Deploy Setup           ║
║      Configurando ferramentas...     ║
╚══════════════════════════════════════╝${colors.reset}
`);
        
        // 1. Verificar se os arquivos necessários existem
        log.step('Verificando arquivos necessários...');
        
        const requiredFiles = [
            'deploy-server.sh',
            'deploy-local.js',
            'DOCUMENTACAO-SERVIDOR.md'
        ];
        
        for (const file of requiredFiles) {
            if (!fs.existsSync(file)) {
                log.error(`Arquivo não encontrado: ${file}`);
                process.exit(1);
            }
        }
        
        log.success('Todos os arquivos necessários encontrados');
        
        // 2. Enviar script de deploy para o servidor
        log.step('Enviando script de deploy para o servidor...');
        await uploadFile('deploy-server.sh', '/var/www/ssesmt/deploy-server.sh');
        log.success('Script de deploy enviado');
        
        // 3. Configurar permissões no servidor
        log.step('Configurando permissões no servidor...');
        await executeSSH('chmod +x /var/www/ssesmt/deploy-server.sh');
        await executeSSH('mkdir -p /var/backups/ssesmt');
        await executeSSH('touch /var/log/ssesmt-deploy.log');
        log.success('Permissões configuradas');
        
        // 4. Testar conectividade
        log.step('Testando conectividade com o servidor...');
        await executeSSH('echo "Conexão SSH funcionando"');
        log.success('Conectividade testada com sucesso');
        
        // 5. Criar scripts de conveniência
        log.step('Criando scripts de conveniência...');
        
        // Script para Windows
        const windowsScript = `@echo off
echo Executando deploy SSESMT...
node deploy-local.js %*
pause`;
        
        fs.writeFileSync('deploy.bat', windowsScript);
        
        // Script para Linux/Mac
        const unixScript = `#!/bin/bash
echo "Executando deploy SSESMT..."
node deploy-local.js "$@"`;
        
        fs.writeFileSync('deploy.sh', unixScript);
        
        if (process.platform !== 'win32') {
            await executeCommand('chmod', ['+x', 'deploy.sh']);
        }
        
        log.success('Scripts de conveniência criados');
        
        // 6. Criar arquivo de configuração
        log.step('Criando arquivo de configuração...');
        
        const config = {
            server: SERVER_CONFIG,
            lastSetup: new Date().toISOString(),
            version: '1.0.0'
        };
        
        fs.writeFileSync('deploy-config.json', JSON.stringify(config, null, 2));
        log.success('Arquivo de configuração criado');
        
        // 7. Teste final
        log.step('Executando teste final...');
        await executeSSH('/var/www/ssesmt/deploy-server.sh status');
        log.success('Teste final concluído');
        
        console.log(`
${colors.green}╔══════════════════════════════════════╗
║            SETUP CONCLUÍDO!          ║
╚══════════════════════════════════════╝${colors.reset}

${colors.cyan}Como usar:${colors.reset}

${colors.yellow}Opção 1 - Menu interativo:${colors.reset}
  node deploy-local.js

${colors.yellow}Opção 2 - Comandos diretos:${colors.reset}
  node deploy-local.js deploy    # Fazer deploy
  node deploy-local.js rollback  # Fazer rollback
  node deploy-local.js status    # Ver status
  node deploy-local.js backup    # Criar backup
  node deploy-local.js health    # Verificar saúde

${colors.yellow}Opção 3 - Scripts de conveniência:${colors.reset}
  ${process.platform === 'win32' ? 'deploy.bat' : './deploy.sh'} deploy
  ${process.platform === 'win32' ? 'deploy.bat' : './deploy.sh'} status

${colors.yellow}Opção 4 - NPM scripts (se tiver package.json):${colors.reset}
  npm run deploy
  npm run status
  npm run backup

${colors.blue}URLs do sistema:${colors.reset}
  Frontend: https://app.ssesmt.com.br/
  API: https://app.ssesmt.com.br/api/

${colors.green}✨ Tudo pronto para usar!${colors.reset}
`);
        
    } catch (error) {
        log.error(`Erro durante o setup: ${error.message}`);
        
        if (error.message.includes('plink.exe') || error.message.includes('pscp.exe')) {
            log.warning('PuTTY não encontrado. Instale o PuTTY para usar no Windows.');
            log.info('Download: https://www.putty.org/');
        }
        
        if (error.message.includes('sshpass')) {
            log.warning('sshpass não encontrado. Instale para usar no Linux/Mac.');
            log.info('Ubuntu/Debian: sudo apt-get install sshpass');
            log.info('macOS: brew install sshpass');
        }
        
        process.exit(1);
    }
}

// Executar setup
if (require.main === module) {
    setup();
}

module.exports = { setup };
