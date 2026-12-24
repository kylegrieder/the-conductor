import { describe, expect, it } from 'vitest';

import { issue, readSession, visitorKey } from '../functions/src/guide/session';
import { NOW } from './snapshot-fixture';

const SECRET = 'a test secret, not a real one';
const HALF_HOUR = 30 * 60_000;

describe('sessions', () => {
    it('reads back what it issued, for half an hour', () => {
        const cookie = issue('abc', 'v', NOW, SECRET);
        expect(readSession(cookie, 'v', NOW + HALF_HOUR - 1, SECRET)).toBe('abc');
        expect(readSession(cookie, 'v', NOW + HALF_HOUR, SECRET)).toBeNull();
    });

    it('refuses anything changed or made up', () => {
        const cookie = issue('abc', 'v', NOW, SECRET);
        const [, expires, signature] = cookie.split('.');
        const forged = [
            `abd.${expires}.${signature}`,
            `abc.${Number(expires) + 1}.${signature}`,
            issue('abc', 'v', NOW, 'another secret'),
            issue('abc', 'someone else', NOW, SECRET),
            `abc.${expires}.`,
            'abc',
            '',
        ];
        expect(forged.map((value) => readSession(value, 'v', NOW, SECRET))).toEqual(
            forged.map(() => null),
        );
    });

    it('counts a visitor without keeping their address, afresh each day', () => {
        const key = visitorKey('203.0.113.7', NOW, SECRET);
        expect(key).toBe(visitorKey('203.0.113.7', NOW + 60_000, SECRET));
        expect(key).not.toBe(visitorKey('203.0.113.8', NOW, SECRET));
        expect(key).not.toBe(visitorKey('203.0.113.7', NOW + 24 * 3_600_000, SECRET));
        expect(key).not.toContain('203');
    });
});
