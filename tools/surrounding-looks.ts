import type { Flat } from '../page/map/types';

// The parking trams' way round, by OpenStreetMap way, from the resort's end of the loading area.
export const TRAM_WAYS: readonly { readonly way: number; readonly back?: true }[] = [
    // Out to the Esplanade, on the left of the two-way road
    { way: 177048852 },
    { way: 761143582 },
    { way: 212592124 },
    { way: 212592116 },
    { way: 179788959 },
    { way: 212592119 },
    { way: 177048854 },
    // Back to the structures, and round between them
    { way: 761143582, back: true },
    { way: 177048852, back: true },
    { way: 177048859 },
    { way: 128168613 },
    { way: 301744198 },
    { way: 570409688 },
    { way: 698823809 },
    { way: 700786217 },
    { way: 1038963281 },
    { way: 699847466 },
    { way: 706609130 },
    { way: 706609123 },
    { way: 700786216 },
    { way: 712183830 },
    { way: 702525710 },
    { way: 177048861 },
    { way: 570409691 },
    { way: 570409690 },
    { way: 128168615 },
];

// The cast members' lots north of the structures, which nobody has mapped, off the aerial photograph.
export const EXTRA_LOTS: readonly Flat[] = [
    [-58.5, -87.3, -48.3, -87.3, -48, -84.6, -47.4, -82.3, -47.3, -79.9, -58.5, -79.9],
    [
        -46.1, -89.1, -32.9, -89.1, -32.6, -86.5, -33.6, -83, -35.3, -80.2, -37.3, -79.6, -42.7,
        -79.6, -42.7, -80.7, -46.1, -80.7,
    ],
];

// Drawn by hand in the page, so the map leaves them out.
export const DRAWN_BY_HAND: ReadonlySet<number> = new Set([
    // The Disneyland Hotel's grounds, towers, lobby, meeting halls, garage and tiki bar
    1597617976, 175144537, 359506943, 49808804, 1208517394, 539394818, 372564803, 293511109,
    197950002, 234524748, 117407268, 408793355, 117425694, 332656920,
    // Pixar Place Hotel with its podium, garage and pool bar
    898234505, 734584452, 734584450, 326490505, 127024451,
    // The two parking structures, their bridges, escalators and globes
    1731545, 1038963270, 681549781, 1038842506, 1038939097, 1038939092, 1038939090, 200396309,
    200396312, 312700737, 312700740, 152418126, 732448681, 698823810, 721808402, 1040438802,
    1038944512, 705921753, 706609134,
    // The west end of Downtown Disney
    337900419, 194434508, 228151959, 200392689, 151678625, 228151964, 1254353989, 1284305134,
    1254353988, 1335120916, 1335120914, 1335120920, 1335116285, 1335116286, 18301711,
]);
