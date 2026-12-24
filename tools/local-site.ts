import { spawn, type ChildProcess } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

export const SITE = 'http://127.0.0.1:8787';

const answers = () =>
    fetch(SITE).then(
        ({ ok }) => ok,
        () => false,
    );

// Refuses a server that is already there, because it could be showing another version of the page.
export async function startSite(): Promise<ChildProcess> {
    if (await answers()) throw new Error(`Something is already running at ${SITE}`);
    const server = spawn('node', ['functions/lib/local.js', '--invented'], { stdio: 'ignore' });
    for (let i = 0; i < 50 && server.exitCode === null; i++) {
        if (await answers()) return server;
        await sleep(100);
    }
    server.kill();
    throw new Error('The local site did not start');
}
