import type { Plugin } from 'vite';

export type Year = '1955' | '2001';

// Set a year to false to keep it off the live site.
export const IS_PUBLIC: Readonly<Record<Year, boolean>> = { 1955: true, 2001: false };
export const YEARS: readonly Year[] = ['1955', '2001'];

// Previews are the only published builds that have the developer tools.
export const yearsIn = (
    env: Readonly<Record<string, string | undefined>>,
    mode: string,
): readonly Year[] =>
    YEARS.filter((year) => IS_PUBLIC[year] || env.VITE_DEV_TOOLS || mode === 'every-year');

export function withoutLink(page: string, year: Year): string {
    const link = new RegExp(`\\s*<a href="/${year}/">[^<]*</a>`);
    if (!link.test(page)) throw new Error(`The menu has no link to ${year} to take out`);
    return page.replace(link, '');
}

// Takes the links to the years that are not built out of the menu.
export const hideYears = (built: readonly Year[]): Plugin => ({
    name: 'hide-years',
    transformIndexHtml: {
        order: 'pre',
        handler: (html, { path }) =>
            path === '/index.html'
                ? YEARS.filter((year) => !built.includes(year)).reduce(withoutLink, html)
                : html,
    },
});
