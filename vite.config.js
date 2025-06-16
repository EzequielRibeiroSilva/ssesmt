import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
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
    force: false // ✅ Não forçar re-otimização
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: undefined
      }
    }
  },
  // ✅ Configurações para evitar problemas de encoding
  define: {
    global: 'globalThis',
  }
})
