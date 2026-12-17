import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  // Libraries change rarely, so keeping them in their own files lets browsers cache them.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [
    { name: 'firebase', test: /node_modules[\\/]@?firebase/ },
    { name: 'motion', test: /node_modules[\\/](gsap|@gsap|lenis)/ },
    { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
  ] } } }, chunkSizeWarningLimit: 700 },
})
