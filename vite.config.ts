import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
    // A mode, because setting a variable inside an npm script works differently on Windows.
    if (mode === 'dev-tools') process.env.VITE_DEV_TOOLS = '1';
    return {
        root: 'page',
        build: { outDir: '../dist', emptyOutDir: true, assetsInlineLimit: 0 },
    };
});
