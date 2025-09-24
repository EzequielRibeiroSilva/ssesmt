import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Plugin para remover logs em produção
const removeLogsPlugin = () => {
  return {
    name: 'remove-logs',
    transform(code, id) {
      if (process.env.NODE_ENV === 'production') {
        // Remover console.log, console.debug, console.info
        code = code.replace(/console.(log|debug|info)\s*\([^)]*\);?/g, '');
        
        // Manter apenas console.error e console.warn críticos
        // Remover logs que podem expor dados sensíveis
        code = code.replace(/console\.(error|warn)\s*\([^)]*(?:token|password|jwt|api[_-]?key)[^)]*\);?/gi, '');
      }
      return code;
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    removeLogsPlugin()
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Configurações de build seguras
    sourcemap: false, // Não gerar sourcemaps em produção
    minify: 'terser',
    terserOptions: {
      compress: {
        // Remover console.log automaticamente
        drop_console: ['log', 'debug', 'info'],
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.debug', 'console.info']
      }
    },
    rollupOptions: {
      output: {
        // Ofuscar nomes de arquivos
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    }
  },
  server: {
    port: 5173,
    host: true
  }
})