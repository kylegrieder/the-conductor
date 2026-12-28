import type { RideFacts } from './ride-facts';

export interface HotelFacts extends Pick<
    RideFacts,
    'fullName' | 'about' | 'openedNote' | 'fact' | 'wikipedia' | 'youtube'
> {
    readonly style: string;
    readonly rooms: string;
    readonly opened: number;
    readonly dining: readonly string[];
}

// By the hotel's name on the map, with room counts from Disney's fact sheets of 2024 and 2026.
export const HOTEL_FACTS: Readonly<Record<string, HotelFacts>> = {
    'Disneyland Hotel': {
        fullName: 'Disneyland Hotel',
        about: "Towers themed to the park's original lands stand round pools, with water slides modeled on the early Monorail.",
        style: 'Disneyland nostalgia',
        rooms: 'About 973, plus 344 in the Villas',
        opened: 1955,
        openedNote: 'The Villas tower followed in 2023',
        dining: ["Goofy's Kitchen", "Trader Sam's Enchanted Tiki Bar", 'Tangaroa Terrace'],
        fact: "Disney didn't own the Disneyland Hotel until 1988, more than three decades after Jack Wrather's company built it.",
        wikipedia: 'Disneyland Hotel (California)',
        youtube: { id: '3sMKG3t5QXw', channel: 'Stepping into Magic' },
    },
    'Grand Californian Hotel': {
        fullName: "Disney's Grand Californian Hotel & Spa",
        about: 'A timber lodge in the Arts and Crafts manner, with its own entrance into Disney California Adventure.',
        style: 'Arts and Crafts lodge',
        rooms: 'About 947, plus 71 villas',
        opened: 2001,
        openedNote: 'The villas were added in 2009',
        dining: ['Napa Rose', 'Storytellers Cafe', 'Hearthstone Lounge'],
        fact: 'The Disneyland Monorail runs right through the Grand Californian, but it never stops there.',
        wikipedia: "Disney's Grand Californian Hotel & Spa",
        youtube: { id: 'rxCCGgpRU0U', channel: 'Disney Parks' },
    },
    'Pixar Place Hotel': {
        fullName: 'Pixar Place Hotel',
        about: 'A high-rise where Pixar films shape the artwork and the floors, with a pool deck and water slide on the roof of its lower wing.',
        style: 'Modern Pixar tower',
        rooms: 'About 479',
        opened: 1984,
        openedNote: 'Became Pixar Place Hotel in 2024',
        dining: ['Great Maple', 'The Sketch Pad Café', 'Small Bytes'],
        fact: "Disney didn't build this hotel: it opened in 1984 as the Emerald of Anaheim, and has had four more names since.",
        wikipedia: 'Pixar Place Hotel',
        youtube: { id: 'JQ8aBWZG1B0', channel: 'The Unofficial Guides' },
    },
};
