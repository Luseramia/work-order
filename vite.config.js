import { defineConfig } from 'vite';

// งานแทรก + การ์ด Jira มาจาก jira-due-backend (/api/work-order/*)
// dev: vite proxy ให้ — ไม่ติด CORS และไม่ต้องรู้ IP ภายใน
// prod: ให้ reverse proxy (nginx) ต่อ /api ไปที่ backend เดียวกัน
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: process.env.API_TARGET ?? 'https://jira-due.tarchunk.win',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
