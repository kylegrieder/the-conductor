export interface Visible {
    readonly height: number;
    readonly offsetTop: number;
}

// Phones lay the keyboard over the page without resizing it, so fixed things end up behind it.
export function sheetRoom(
    pageHeight: number,
    { height, offsetTop }: Visible,
): { readonly covered: number; readonly room: number } {
    return { covered: Math.max(pageHeight - height - offsetTop, 0), room: height };
}
