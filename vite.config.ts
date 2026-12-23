import { defineConfig } from 'vite';

export default defineConfig({
    root: 'page',
    build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0 },
    server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
    preview: { proxy: { '/api': 'http://127.0.0.1:8787' } },
});
