import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

// One file with everything inside, so it runs with Node alone.
export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  ssr: { noExternal: true },
  build: {
    ssr: 'src/index.ts',
    target: 'node20',
    outDir: 'dist',
    rollupOptions: { output: { entryFileNames: 'pr-sift-mcp.mjs', banner: '#!/usr/bin/env node' } },
  },
})
