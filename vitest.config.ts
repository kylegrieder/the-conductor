import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['test/**/*.test.ts'],
        // Building the whole resort takes several seconds where the computer is busy.
        testTimeout: 30_000,
    },
});
