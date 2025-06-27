import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Carregar variáveis de ambiente baseadas no modo
  const env = loadEnv(mode, process.cwd(), '')

  return {
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    open: false, // ✅ NUNCA abrir navegador automaticamente
    cors: true,
    hmr: {
      port: 5175,
      overlay: false // ✅ Evitar overlay que pode causar conflitos
    },
    // ✅ Configurações para evitar conflitos de terminal
    middlewareMode: false,
    fs: {
      strict: false
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
    force: false, // ✅ Não forçar re-otimização
    esbuildOptions: {
      target: 'es2015'
    }
  },
  build: {
    // Otimizações para acelerar o build
    target: 'es2015',
    minify: 'esbuild',
    sourcemap: false,
    cssCodeSplit: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom']
        }
      }
    }
  },
  // ✅ Configurações para evitar problemas de encoding
  define: {
    global: 'globalThis',
    // Disponibilizar variáveis de ambiente para o cliente
    __API_URL__: JSON.stringify(env.VITE_API_URL || 'http://localhost:5002/api'),
    __NODE_ENV__: JSON.stringify(env.NODE_ENV || mode),
  },
  // Configurações específicas por ambiente
  envPrefix: 'VITE_',
  envDir: '.',
  }
})
