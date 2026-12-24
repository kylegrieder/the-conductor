import { createHmac, timingSafeEqual } from 'node:crypto';

import { dayOf } from './budget';
import { LIMITS } from './limits';

const sign = (text: string, secret: string): string =>
    createHmac('sha256', secret).update(text).digest('base64url');

export function issue(id: string, now: number, secret: string): string {
    const body = `${id}.${now + LIMITS.sessionMs}`;
    return `${body}.${sign(`session:${body}`, secret)}`;
}

export function readSession(cookie: string, now: number, secret: string): string | null {
    const [id, expires, signature] = cookie.split('.');
    if (!id || !expires || !signature) return null;
    const expected = Buffer.from(sign(`session:${id}.${expires}`, secret));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return now < Number(expires) ? id : null;
}

// The day is part of the hash, so visits on different days cannot be matched up.
export const visitorKey = (address: string, now: number, secret: string): string =>
    sign(`visitor:${dayOf(now)}:${address}`, secret);
