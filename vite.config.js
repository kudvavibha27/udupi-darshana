import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
// The robot's file is served next to the website, without its own working notes.
const liveFile = dir => ({ name: 'live-file', closeBundle() { const j = JSON.parse(readFileSync('src/data/live.json', 'utf8')); delete j.raw; mkdirSync(dir, { recursive: true }); writeFileSync(dir + '/live.json', JSON.stringify(j)); copyFileSync(dir + '/index.html', dir + '/404.html') } })
export default defineConfig(({ mode }) => {
  const preview = mode === 'preview', dir = preview ? 'dist-preview' : 'dist', admin = !preview && loadEnv(mode, '.').VITE_BOOKING_DESK === '1'
  return { plugins: [react(), ...(mode === 'test' ? [] : [liveFile(dir)])], base: './', build: { outDir: dir, rollupOptions: { input: { main: 'index.html', ...(admin ? { admin: 'admin.html' } : {}) } } }, test: { testTimeout: 20000, hookTimeout: 40000 } }
})
