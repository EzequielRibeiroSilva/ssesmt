#!/usr/bin/env node

/**
 * Script de Deploy Local - SSESMT
 * Executa deploy remoto no servidor via SSH
 */

const { spawn } = require('child_process');
const readline = require('readline');
const path = require('path');

// Configurações do servidor
const SERVER_CONFIG = {
    host: '147.93.146.61',
    user: 'root',
    password: '7Wyr1Tb6wAa',
    projectPath: '/var/www/ssesmt'
};

// Cores para console
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m'
};

// Função para log colorido
const log = {
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    success: (msg) => console.log(`${colors.green}✅${colors.reset} ${msg}`),
    error: (msg) => console.log(`${colors.red}❌${colors.reset} ${msg}`),
    warning: (msg) => console.log(`${colors.yellow}⚠️${colors.reset} ${msg}`),
    step: (msg) => console.log(`${colors.cyan}🔄${colors.reset} ${msg}`)
};

// Função para executar comando SSH
function executeSSH(command, options = {}) {
    return new Promise((resolve, reject) => {
        const { showOutput = true, timeout = 300000 } = options; // 5 minutos timeout
        
        log.step(`Executando: ${command}`);
        
        // Usar plink do PuTTY se estiver no Windows
        const isWindows = process.platform === 'win32';
        let sshCommand, sshArgs;
        
        if (isWindows) {
            // Tentar usar plink do PuTTY
            sshCommand = 'C:\\Program Files\\PuTTY\\plink.exe';
            sshArgs = [
                '-ssh',
                `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}`,
                '-pw', SERVER_CONFIG.password,
                '-batch',
                command
            ];
        } else {
            // Linux/Mac - usar sshpass se disponível
            sshCommand = 'sshpass';
            sshArgs = [
                '-p', SERVER_CONFIG.password,
                'ssh',
                '-o', 'StrictHostKeyChecking=no',
                `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}`,
                command
            ];
        }
        
        const childProcess = spawn(sshCommand, sshArgs, {
            stdio: showOutput ? 'inherit' : 'pipe'
        });

        let output = '';
        let errorOutput = '';

        if (!showOutput) {
            childProcess.stdout?.on('data', (data) => {
                output += data.toString();
            });

            childProcess.stderr?.on('data', (data) => {
                errorOutput += data.toString();
            });
        }

        // Timeout
        const timer = setTimeout(() => {
            childProcess.kill();
            reject(new Error(`Comando expirou após ${timeout/1000} segundos`));
        }, timeout);

        childProcess.on('close', (code) => {
            clearTimeout(timer);
            if (code === 0) {
                resolve({ code, output, error: errorOutput });
            } else {
                reject(new Error(`Comando falhou com código ${code}: ${errorOutput}`));
            }
        });

        childProcess.on('error', (err) => {
            clearTimeout(timer);
            reject(err);
        });
    });
}

// Função para verificar se o script de deploy existe no servidor
async function checkDeployScript() {
    try {
        await executeSSH('test -f /var/www/ssesmt/deploy-server.sh', { showOutput: false });
        return true;
    } catch {
        return false;
    }
}

// Função para enviar script de deploy para o servidor
async function uploadDeployScript() {
    log.step('Enviando script de deploy para o servidor...');
    
    const isWindows = process.platform === 'win32';
    
    if (isWindows) {
        // Usar pscp do PuTTY
        return new Promise((resolve, reject) => {
            const process = spawn('C:\\Program Files\\PuTTY\\pscp.exe', [
                '-pw', SERVER_CONFIG.password,
                'deploy-server.sh',
                `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}:/var/www/ssesmt/`
            ], { stdio: 'inherit' });
            
            process.on('close', (code) => {
                if (code === 0) {
                    resolve();
                } else {
                    reject(new Error(`Erro ao enviar arquivo: código ${code}`));
                }
            });
        });
    } else {
        // Linux/Mac - usar scp
        return new Promise((resolve, reject) => {
            const process = spawn('sshpass', [
                '-p', SERVER_CONFIG.password,
                'scp',
                '-o', 'StrictHostKeyChecking=no',
                'deploy-server.sh',
                `${SERVER_CONFIG.user}@${SERVER_CONFIG.host}:/var/www/ssesmt/`
            ], { stdio: 'inherit' });
            
            process.on('close', (code) => {
                if (code === 0) {
                    resolve();
                } else {
                    reject(new Error(`Erro ao enviar arquivo: código ${code}`));
                }
            });
        });
    }
}

// Função para fazer deploy
async function deploy() {
    try {
        log.info('🚀 Iniciando deploy automático...');
        
        // Verificar se o script existe no servidor
        const scriptExists = await checkDeployScript();
        
        if (!scriptExists) {
            log.warning('Script de deploy não encontrado no servidor. Enviando...');
            await uploadDeployScript();
            await executeSSH('chmod +x /var/www/ssesmt/deploy-server.sh');
            log.success('Script de deploy enviado e configurado');
        }
        
        // Executar deploy
        log.step('Executando deploy no servidor...');
        await executeSSH('/var/www/ssesmt/deploy-server.sh deploy');
        
        log.success('🎉 Deploy concluído com sucesso!');
        log.info('🌐 Frontend: https://app.ssesmt.com.br/');
        log.info('🔗 API: https://app.ssesmt.com.br/api/');
        
    } catch (error) {
        log.error(`Erro durante o deploy: ${error.message}`);
        process.exit(1);
    }
}

// Função para fazer rollback
async function rollback() {
    try {
        log.warning('🔄 Iniciando rollback...');
        
        await executeSSH('/var/www/ssesmt/deploy-server.sh rollback');
        
        log.success('✅ Rollback concluído com sucesso!');
        
    } catch (error) {
        log.error(`Erro durante o rollback: ${error.message}`);
        process.exit(1);
    }
}

// Função para verificar status
async function status() {
    try {
        log.info('📊 Verificando status do servidor...');
        
        await executeSSH('/var/www/ssesmt/deploy-server.sh status');
        
    } catch (error) {
        log.error(`Erro ao verificar status: ${error.message}`);
        process.exit(1);
    }
}

// Função para criar backup
async function backup() {
    try {
        log.info('💾 Criando backup...');
        
        await executeSSH('/var/www/ssesmt/deploy-server.sh backup');
        
        log.success('Backup criado com sucesso!');
        
    } catch (error) {
        log.error(`Erro ao criar backup: ${error.message}`);
        process.exit(1);
    }
}

// Função para verificar saúde
async function health() {
    try {
        log.info('🏥 Verificando saúde da aplicação...');
        
        await executeSSH('/var/www/ssesmt/deploy-server.sh health');
        
    } catch (error) {
        log.error(`Erro ao verificar saúde: ${error.message}`);
        process.exit(1);
    }
}

// Função para mostrar menu interativo
function showMenu() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    console.log(`
${colors.cyan}╔══════════════════════════════════════╗
║           SSESMT Deploy Tool         ║
╚══════════════════════════════════════╝${colors.reset}

Escolha uma opção:

${colors.green}1.${colors.reset} 🚀 Deploy (atualizar aplicação)
${colors.yellow}2.${colors.reset} 🔄 Rollback (voltar versão anterior)
${colors.blue}3.${colors.reset} 📊 Status (verificar serviços)
${colors.magenta}4.${colors.reset} 💾 Backup (criar backup manual)
${colors.cyan}5.${colors.reset} 🏥 Health (verificar saúde da app)
${colors.red}6.${colors.reset} ❌ Sair

`);
    
    rl.question('Digite sua escolha (1-6): ', async (answer) => {
        rl.close();
        
        switch (answer.trim()) {
            case '1':
                await deploy();
                break;
            case '2':
                await rollback();
                break;
            case '3':
                await status();
                break;
            case '4':
                await backup();
                break;
            case '5':
                await health();
                break;
            case '6':
                log.info('👋 Até logo!');
                process.exit(0);
                break;
            default:
                log.error('Opção inválida!');
                process.exit(1);
        }
    });
}

// Função principal
function main() {
    const args = process.argv.slice(2);
    const command = args[0];
    
    console.log(`${colors.cyan}
╔══════════════════════════════════════╗
║           SSESMT Deploy Tool         ║
║         Servidor: 147.93.146.61      ║
╚══════════════════════════════════════╝${colors.reset}
`);
    
    switch (command) {
        case 'deploy':
            deploy();
            break;
        case 'rollback':
            rollback();
            break;
        case 'status':
            status();
            break;
        case 'backup':
            backup();
            break;
        case 'health':
            health();
            break;
        case undefined:
            showMenu();
            break;
        default:
            console.log(`
Uso: node deploy-local.js [comando]

Comandos disponíveis:
  deploy   - Executa deploy completo
  rollback - Volta para o backup mais recente
  status   - Mostra status dos serviços
  backup   - Cria backup manual
  health   - Verifica saúde da aplicação

Sem comando: abre menu interativo
`);
            process.exit(1);
    }
}

// Executar
if (require.main === module) {
    main();
}

module.exports = { deploy, rollback, status, backup, health };
