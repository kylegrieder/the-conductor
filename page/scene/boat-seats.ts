import type { RideAlongKey } from '../ride-alongs';
import { FLEETS, INDOORS, UNDER_WAY, type Fleet } from './ride-boats';
import type { RoomName, Seat } from './ride-path';

interface Place extends Pick<Seat, 'high' | 'aside' | 'turn'> {
    readonly fleet: string;
    // How far ahead of the middle of the boat a guest sits.
    readonly front: number;
    readonly roomAt?: (x: number, z: number) => RoomName;
}

function seatIn({ fleet: name, front, roomAt, ...place }: Place): Seat {
    const fleet: Fleet | undefined = FLEETS.find((each) => each.name === name);
    if (!fleet) throw new Error(`No boats are called ${name}`);
    const { course, phase = 0, spin } = fleet;
    return {
        ...place,
        curve: course.curve,
        speed: 0.2,
        distanceAt: (seconds, length) =>
            ((course.alongAt(UNDER_WAY + seconds + phase * course.lap) + front) / course.length) *
            length,
        ...(roomAt && { roomAt: ({ x, z }) => (INDOORS(x, z) ? roomAt(x, z) : undefined) }),
        ...(spin && { spinAt: (seconds) => spin * (UNDER_WAY + seconds) }),
    };
}

export const BOAT_SEATS = {
    // At the rail of the upper deck, in front of the cabins
    twain: () => seatIn({ fleet: 'Mark Twain', front: 1.2, high: 0.66 }),
    canoes: () => seatIn({ fleet: 'canoes', front: 0.05, high: 0.19 }),
    jungle: () => seatIn({ fleet: 'launches', front: 0.33, high: 0.25 }),
    storybook: () =>
        seatIn({
            fleet: 'story boats',
            front: 0.16,
            high: 0.17,
            roomAt: (x) => (x > 0 ? 'whale' : 'grotto'),
        }),
    grizzly: () => seatIn({ fleet: 'rapids rafts', front: 0, high: 0.17, roomAt: () => 'grotto' }),
} as const satisfies Partial<Record<RideAlongKey, () => Seat>>;
