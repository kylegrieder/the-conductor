import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

import { sharePages } from './tools/share-pages';

// Only the shaders still hold line breaks once the code is minified, and they need no indents.
const withoutIndents = (): Plugin => ({
    name: 'without-indents',
    apply: 'build',
    generateBundle(_, bundle) {
        for (const file of Object.values(bundle))
            if (file.type === 'chunk') file.code = file.code.replace(/\n\s+/g, '\n');
    },
});

const WORKER = "new URL('./crowd-worker.ts', import.meta.url)";

// Vite gives a worker its own copy of Three.js, where this lets it share the page's.
const withSharedWorker = (): Plugin => ({
    name: 'with-shared-worker',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
        if (!id.endsWith('/crowd-planner.ts')) return undefined;
        if (!code.includes(WORKER)) this.error('The crowd worker is no longer where it was');
        const worker = fileURLToPath(new URL('page/scene/crowd-worker.ts', import.meta.url));
        const file = this.emitFile({ type: 'chunk', id: worker, name: 'crowd-worker' });
        return { code: code.replace(WORKER, `import.meta.ROLLUP_FILE_URL_${file}`), map: null };
    },
});

export default defineConfig(({ mode }) => {
    // A mode, because setting a variable inside an npm script works differently on Windows.
    if (mode === 'dev-tools') process.env.VITE_DEV_TOOLS = '1';
    return {
        root: 'page',
        plugins: [withoutIndents(), withSharedWorker(), sharePages()],
        build: {
            outDir: '../dist',
            emptyOutDir: true,
            assetsInlineLimit: 0,
            rolldownOptions: {
                input: { index: 'page/index.html', mini: 'page/mini/index.html' },
            },
        },
    };
});
