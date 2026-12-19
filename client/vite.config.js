import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { PROJECTG_API_TARGET } = loadEnv(mode, process.cwd(), 'PROJECTG_')
  const proxy = {
    '/api': {
      target: PROJECTG_API_TARGET || 'http://127.0.0.1:5000',
      changeOrigin: true,
    },
  }

  return {
    server: { proxy },
    preview: { proxy },
  }
})
