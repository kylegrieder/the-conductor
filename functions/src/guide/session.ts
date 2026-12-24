import { createHmac, timingSafeEqual } from 'node:crypto';

import { dayOf } from './budget';
import { LIMITS } from './limits';

const sign = (text: string, secret: string): string =>
    createHmac('sha256', secret).update(text).digest('base64url');

export function issue(id: string, visitor: string, now: number, secret: string): string {
    const body = `${id}.${now + LIMITS.sessionMs}`;
    return `${body}.${sign(`session:${visitor}:${body}`, secret)}`;
}

// Tied to the visitor's address, so one human check cannot be spent as many visitors.
export function readSession(
    given: string,
    visitor: string,
    now: number,
    secret: string,
): string | null {
    const [id, expires, signature] = given.split('.');
    if (!id || !expires || !signature) return null;
    const expected = Buffer.from(sign(`session:${visitor}:${id}.${expires}`, secret));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    return now < Number(expires) ? id : null;
}

// The day is part of the hash, so visits on different days cannot be matched up.
export const visitorKey = (address: string, now: number, secret: string): string =>
    sign(`visitor:${dayOf(now)}:${address}`, secret);
