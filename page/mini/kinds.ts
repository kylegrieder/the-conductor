// What a block can be, in the order that the packed park counts them.
export const KINDS = [
    'nothing',
    'grass',
    'path',
    'water',
    'road',
    'tree',
    'sand',
    'terracotta',
    'cream',
    'slate',
    'teal',
    'rock',
    'redrock',
    'snow',
    'white',
    'castle',
    'spire',
] as const;
export type Kind = (typeof KINDS)[number];

export const COLOURS: Readonly<Record<Kind, number>> = {
    nothing: 0x000000,
    grass: 0x6fae4a,
    path: 0xd9b990,
    water: 0x2f9fc4,
    road: 0x6d7180,
    tree: 0x2f7a3d,
    sand: 0xd8b26a,
    terracotta: 0xc8643f,
    cream: 0xe9d6ad,
    slate: 0x7f8fa8,
    teal: 0x3f9a92,
    rock: 0x9a8468,
    redrock: 0xc05a32,
    snow: 0xf4f8ff,
    white: 0xe8ecf2,
    castle: 0xf0a9b8,
    spire: 0x3568b8,
};

const WITH_WINDOWS: readonly Kind[] = ['terracotta', 'cream', 'slate', 'teal'];
export const hasWindows = (kind: Kind): boolean => WITH_WINDOWS.includes(kind);

const FLOODLIT: readonly Kind[] = ['castle', 'spire', 'snow'];
export const isFloodlit = (kind: Kind): boolean => FLOODLIT.includes(kind);
