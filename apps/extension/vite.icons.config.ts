import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: { entry: 'src/features/icons/iconsEntry.ts', formats: ['iife'], name: 'PrSiftIcons', fileName: () => 'icons.js' },
  },
})
