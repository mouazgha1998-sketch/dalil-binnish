import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/functions': {
        target: 'https://mmqtzrgydvvmegrigmqv.supabase.co',
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
      },
    },
  },
})