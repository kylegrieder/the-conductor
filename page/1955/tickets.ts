type Letter = 'A' | 'B' | 'C';
type Ticket = readonly [letter: Letter, cents: number, only?: string];

// As printed on the first adult ticket books, which were sold from 11 October 1955.
export const TICKETS: Readonly<Record<string, readonly Ticket[]>> = {
    carrousel: [['A', 10]],
    'tea-party': [['B', 25]],
    dumbo: [['B', 25]],
    'casey-jr': [['B', 25]],
    'canal-boats': [['B', 25, 'the boats while they still ran']],
    'club-theater': [['B', 25]],
    'phantom-boats': [['B', 25]],
    'frontierland-station': [['B', 50, 'the freight train']],
    station: [['C', 50, 'the passenger train']],
    'peter-pan': [['C', 35]],
    'mr-toad': [['C', 35]],
    'snow-white': [['C', 35]],
    autopia: [['C', 35]],
    'rocket-to-the-moon': [['C', 50]],
    'mark-twain': [['C', 50]],
    'mule-pack': [['C', 50]],
    'jungle-cruise': [['C', 50]],
    stagecoach: [
        ['C', 50, 'the stagecoach'],
        ['B', 25, 'a covered wagon'],
    ],
};

// What was paid for in other ways, where more than one account of it agrees.
const PRICES: Readonly<Record<string, string>> = {
    'main-street':
        'The park itself cost $1, or 50¢ for a child. A streetcar or the cinema was 10¢ more.',
    circus: '50¢, or $1 for a reserved seat, on top of the way into the park.',
    'keel-boats': 'A C ticket. Accounts differ on what it cost in cash.',
    'parking-lot': '25¢ a day for each car.',
    hotel: 'Rooms began at about $15 a night.',
};
export const priceText = (id: string): string | undefined => PRICES[id];

export function ticketText(id: string): string | undefined {
    const tickets = TICKETS[id];
    if (!tickets) return undefined;
    const each = tickets.map(
        ([letter, cents, only]) => `${letter}, worth ${cents}¢${only ? `, for ${only}` : ''}`,
    );
    return `${each.join('; ')}. From the first adult ticket books, sold from October 11, 1955.`;
}
