import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const url = new URL(loadEnv(mode, '.', 'VITE_').VITE_API_BASE_URL?.trim() || 'about:blank')
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || url.pathname.replace(/\/+$/, '') !== '/api/v1.0') {
      throw new Error('Set VITE_API_BASE_URL to the full API URL ending in /api/v1.0')
    }
  }
  return {
    optimizeDeps: { include: ['exceljs', 'jspdf', 'jspdf-autotable'] },
    plugins: [react()],
  }
})
