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

export default defineConfig(({ mode }) => {
    // A mode, because setting a variable inside an npm script works differently on Windows.
    if (mode === 'dev-tools') process.env.VITE_DEV_TOOLS = '1';
    return {
        root: 'page',
        plugins: [withoutIndents(), sharePages()],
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
