import { defineConfig } from 'vite';

// One classic script and one stylesheet, so the page also opens from disk
// (browsers block module scripts on file://). The HTML is written by hand.
export default defineConfig({
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: '../../topics/aws-aip-c01/rag/build',
    emptyOutDir: true,
    lib: { entry: 'src/main.jsx', formats: ['iife'], name: 'RagDiagram', fileName: () => 'rag.js', cssFileName: 'rag' },
  },
});
