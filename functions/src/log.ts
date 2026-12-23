type Level = 'info' | 'warn' | 'error';

// Cloud Logging reads one JSON object per line and takes its level from "severity".
export function log(
    level: Level,
    event: string,
    fields: Readonly<Record<string, unknown>> = {},
): void {
    const severity = { info: 'INFO', warn: 'WARNING', error: 'ERROR' }[level];
    process.stdout.write(`${JSON.stringify({ severity, message: event, event, ...fields })}\n`);
}
