export type View = 'park' | 'list';

export const SMALL_SCREEN = 820;
// Matches the widths and heights at which the style sheet folds every button into the menu.
export const PHONE = '(max-width: 730px), (max-height: 480px)';
export const DEFAULT_VIEW: View = 'park';
const NO_3D = "This browser can't show the 3D park, so here are the waits as a list.";

export function chooseView(
    search: string,
    has3d: boolean,
): { readonly view: View; readonly note: string } {
    const asked = new URLSearchParams(search).get('view');
    const wanted = asked === 'park' || asked === 'list' ? asked : DEFAULT_VIEW;
    return wanted === 'park' && !has3d ? { view: 'list', note: NO_3D } : { view: wanted, note: '' };
}
