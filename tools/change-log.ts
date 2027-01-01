import { execFileSync } from 'node:child_process';

import type { Plugin } from 'vite';

import { CHANGE_LOG, type Change } from '../page/change-log';
import { LAST_PAST, PAST } from './change-log-past';
import { YEARS, type Year } from './time-machine';

const MERGE = /^(\S+)\x1f([^\x1f]*)\x1fMerge pull request #(\d+) from \S+(?:\n+([^\n]+))?/;
const PREFIX = /^([a-z]+)(?:\([^)]*\))?!?: */;
const UNSEEN = new Set(['docs', 'chore', 'ci', 'test', 'build', 'refactor', 'style']);
const anaheimDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' });

function titleFrom(said: string): string | undefined {
    const kind = PREFIX.exec(said)?.[1];
    if (!said || (kind && UNSEEN.has(kind))) return undefined;
    const title = said.replace(PREFIX, '');
    return title.charAt(0).toUpperCase() + title.slice(1);
}

// Reads merges as `git log` gives them, newest first, back to where the known past ends.
export function changesIn(
    log: string,
    firstCommit: (parents: string) => string,
    past: typeof PAST = PAST,
    lastPast = LAST_PAST,
): readonly Change[] {
    const merged = log.split('\x1e').flatMap((entry) => {
        const [, date = '', parents = '', digits, full] = MERGE.exec(entry.trim()) ?? [];
        const number = Number(digits);
        if (!digits || number <= lastPast) return [];
        // GitHub sometimes merges without the pull request's title.
        const title = titleFrom(full?.trim() ?? firstCommit(parents));
        return title ? [{ number, day: anaheimDay.format(new Date(date)), title }] : [];
    });
    return [...merged, ...past.map(([number, day, title]) => ({ number, day, title }))];
}

export const withoutYears = (
    changes: readonly Change[],
    hidden: readonly string[],
): readonly Change[] => changes.filter(({ title }) => !hidden.some((year) => title.includes(year)));

const git = (...args: string[]): string =>
    execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e8 });

function firstCommit(parents: string): string {
    const range = parents.split(' ').slice(0, 2).join('..');
    return git('log', '--reverse', '--no-merges', '--format=%s', range).split('\n')[0] ?? '';
}

function readChanges(warn: (text: string) => void): readonly Change[] {
    try {
        const log = git('log', '--first-parent', '--merges', '--format=%cI%x1f%P%x1f%B%x1e');
        return changesIn(log, firstCommit);
    } catch (error) {
        // Whoever downloads the code without its history can still build it.
        warn(`The change log stops at ${LAST_PAST}, without the git history: ${String(error)}`);
        return changesIn('', firstCommit);
    }
}

export const changeLog = (built: readonly Year[]): Plugin => ({
    name: 'change-log',
    apply: 'build',
    generateBundle() {
        // A deploy from a shallow checkout would quietly stop telling of anything new.
        if (process.env.CI && git('rev-parse', '--is-shallow-repository').trim() === 'true')
            this.error('The change log needs the whole git history: set fetch-depth to 0');
        const hidden = YEARS.filter((year) => !built.includes(year));
        const changes = withoutYears(readChanges(this.warn.bind(this)), hidden);
        this.emitFile({ type: 'asset', fileName: CHANGE_LOG, source: JSON.stringify(changes) });
    },
});
