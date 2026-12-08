import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // .env의 GMS_KEY를 import.meta.env.GMS_KEY로 읽을 수 있게 한다
  envPrefix: ['VITE_', 'GMS_'],
  server: {
    // GMS는 브라우저의 사전 확인(CORS preflight) 요청을 거부하므로,
    // 개발 서버가 /gms 요청을 GMS로 대신 전달한다. (npm run dev에서만 동작)
    proxy: {
      '/gms': {
        target: 'https://gms.ssafy.io',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/gms/, '/gmsapi/api.openai.com'),
      },
    },
  },
})
