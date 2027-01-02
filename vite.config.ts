import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

import { changeLog } from './tools/change-log';
import { sharePages } from './tools/share-pages';
import { hideYears, yearsIn } from './tools/time-machine';

// Only the shaders still hold line breaks once the code is minified, and they need no indents.
const slimShaders = (code: string): string =>
    code
        .replace(/\n\s+/g, '\n')
        .replace(/\n\/\/[^\n`]*(?=\n)/g, '')
        .replace(/\n[^\n`'"$#]*;(?=\n)/g, (line) => line.replace(/ ?([=*/,<>()]) ?/g, '$1'));

const withSlimShaders = (): Plugin => ({
    name: 'with-slim-shaders',
    apply: 'build',
    generateBundle(_, bundle) {
        for (const file of Object.values(bundle))
            if (file.type === 'chunk') file.code = slimShaders(file.code);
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

const TODAY = '/page/main.ts';
const THEN = ['/page/1955/main.ts', '/page/2001/main.ts'];
const TINY = '/page/mini/main.ts';
const SCENE = '/page/scene/index.ts';
const WORKER_FILE = '/crowd-worker.ts';
const FLEET = /street-(models|fleet)\.ts/;
const SONGS = /[\\/]page[\\/](songs|land-songs|tune)\.ts$/;
const HEARING = /[\\/]page[\\/](hearing|listening|noises|park-noise|recordings)\.ts$/;

// Moves what both parks draw into one chunk, or today's first download would grow with the split.
function sharedByBothParks() {
    const shared = new Set<string>();
    const [models, scene] = [new Set<string>(), new Set<string>()];
    const plugin: Plugin = {
        name: 'shared-by-both-parks',
        apply: 'build',
        buildEnd() {
            const reach = (entry: string, later: boolean) => {
                const start = [...this.getModuleIds()].filter((id) =>
                    id.replaceAll('\\', '/').endsWith(entry),
                );
                const found = new Set(start);
                for (const id of found) {
                    const info = this.getModuleInfo(id);
                    info?.importedIds.forEach((next) => found.add(next));
                    if (later) info?.dynamicallyImportedIds.forEach((next) => found.add(next));
                }
                return found;
            };
            const today = reach(TODAY, true);
            const apart = [reach(TODAY, false), reach(TINY, true)];
            const worker = reach(WORKER_FILE, false);
            const free = (id: string) => !apart.some((other) => other.has(id)) && !FLEET.test(id);
            for (const entry of THEN)
                for (const id of reach(entry, true)) if (today.has(id) && free(id)) shared.add(id);
            // Grouping anything stops the bundler from folding small shared files back into this.
            for (const id of reach(SCENE, false))
                if (!shared.has(id) && free(id)) (worker.has(id) ? models : scene).add(id);
        },
    };
    const groups = [
        { name: 'shared', test: (id: string) => shared.has(id), priority: 5 },
        { name: 'models', test: (id: string) => models.has(id), priority: 4 },
        { name: 'scene', test: (id: string) => scene.has(id), priority: 4 },
        { name: 'street-fleet', test: FLEET, priority: 6 },
        { name: 'songs', test: SONGS, priority: 6 },
        { name: 'hearing', test: HEARING, priority: 6 },
    ];
    return { plugin, codeSplitting: { includeDependenciesRecursively: false, groups } };
}

export default defineConfig(({ mode }) => {
    // A mode, because setting a variable inside an npm script works differently on Windows.
    if (mode === 'dev-tools') process.env.VITE_DEV_TOOLS = '1';
    const years = yearsIn(process.env, mode);
    const isBoth = years.length > 0;
    const { plugin, codeSplitting } = sharedByBothParks();
    return {
        root: 'page',
        plugins: [
            withSlimShaders(),
            withSharedWorker(),
            sharePages(),
            hideYears(years),
            changeLog(years),
            ...(isBoth ? [plugin] : []),
        ],
        build: {
            outDir: '../dist',
            emptyOutDir: true,
            assetsInlineLimit: 0,
            rolldownOptions: {
                input: {
                    index: 'page/index.html',
                    mini: 'page/mini/index.html',
                    ...Object.fromEntries(years.map((year) => [year, `page/${year}/index.html`])),
                },
                output: isBoth ? { codeSplitting } : {},
            },
        },
    };
});
