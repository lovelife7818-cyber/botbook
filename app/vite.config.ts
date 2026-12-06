import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative asset paths: the same dist/ build must work from a domain root
  // (HF static Space) and from a project subpath (GitHub Pages /botbook/).
  base: "./",
})
