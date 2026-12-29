import type { Plugin } from 'vite';

// Set this to false to take the park of 1955 off the live site.
export const IS_PUBLIC: boolean = true;

// Previews are the only published builds that have the developer tools.
export const hasTimeMachine = (
    env: Readonly<Record<string, string | undefined>>,
    mode: string,
): boolean => IS_PUBLIC || Boolean(env.VITE_DEV_TOOLS) || mode === 'with-1955';

const LINK = /\s*<a href="\/1955\/">[^<]*<\/a>/;

export function withoutLink(page: string): string {
    if (!LINK.test(page)) throw new Error('The menu has no link to 1955 to take out');
    return page.replace(LINK, '');
}

export const hideTimeMachine = (): Plugin => ({
    name: 'hide-time-machine',
    transformIndexHtml: {
        order: 'pre',
        handler: (html, { path }) => (path === '/index.html' ? withoutLink(html) : html),
    },
});
