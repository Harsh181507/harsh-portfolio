import { statSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the Terminal window shows these in "ls -l"
  define: { __BUILT__: Date.now(), __RESUME_SIZE__: statSync(new URL('public/Resume.pdf', import.meta.url)).size },
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: ['..'] }, // profile.json lives with the backend so the site and the AI share it
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
