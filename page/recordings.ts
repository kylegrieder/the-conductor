import type { Recording } from './noises';

const FILES = import.meta.glob<string>('./sounds/*.mp3', {
    eager: true,
    query: '?url',
    import: 'default',
});
const TIMEOUT_MS = 20_000;

export async function fetchRecording(name: Recording): Promise<ArrayBuffer> {
    const url = FILES[`./sounds/${name}.mp3`];
    if (!url) throw new Error(`No recording of ${name}`);
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`The recording of ${name} answered ${response.status}`);
    return response.arrayBuffer();
}
