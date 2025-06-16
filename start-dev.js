const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Iniciando Frontend SSESMT...');
console.log('📍 Diretório:', process.cwd());

// Verificar se estamos no diretório correto
const packageJsonPath = path.join(process.cwd(), 'package.json');
try {
  require(packageJsonPath);
  console.log('✅ package.json encontrado');
} catch (error) {
  console.error('❌ package.json não encontrado!');
  process.exit(1);
}

// Função para executar comando
function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`🔧 Executando: ${command} ${args.join(' ')}`);
    
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      ...options
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Comando falhou com código ${code}`));
      }
    });

    child.on('error', (error) => {
      reject(error);
    });
  });
}

async function startFrontend() {
  try {
    console.log('🔍 Verificando Node.js...');
    await runCommand('node', ['--version']);
    await runCommand('npm', ['--version']);

    console.log('🧹 Limpando cache...');
    try {
      await runCommand('rm', ['-rf', '.vite']);
      await runCommand('rm', ['-rf', 'dist']);
    } catch (error) {
      console.log('⚠️  Erro ao limpar cache (ignorando):', error.message);
    }

    console.log('📦 Verificando dependências...');
    try {
      require('./node_modules');
      console.log('✅ node_modules encontrado');
    } catch (error) {
      console.log('📦 Instalando dependências...');
      await runCommand('npm', ['install']);
    }

    console.log('🚀 Iniciando Vite...');
    console.log('📱 Frontend será acessível em: http://localhost:5173');
    console.log('🔗 Backend configurado para: http://localhost:5001/api');
    
    // Iniciar Vite
    await runCommand('npx', ['vite', '--host', '0.0.0.0', '--port', '5173']);

  } catch (error) {
    console.error('❌ Erro ao iniciar frontend:', error.message);
    process.exit(1);
  }
}

startFrontend();
