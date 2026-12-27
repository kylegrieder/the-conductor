import type { Flat } from '../map/types';
import { addBox, rectangle } from './boxes';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

const [TIMBER, METAL, SAGE, CLAY] = ['#8a6242', '#4b5357', '#9db09a', '#b5694a'];

// Between the buses' way out and the walk in.
const PILLARS = { x: [30.4, 31.7], z: [-1.75, 3.35] } as const;

// The walk in from Harbor Boulevard: plain pillars with a beam across, and rows of bus shelters.
function addPillars(put: Put): void {
    for (const x of PILLARS.x) {
        for (const z of PILLARS.z) {
            addBox(put, CLAY, [x - 0.1, x + 0.1], [0, 0.72], [z - 0.1, z + 0.1]);
            put(slopes(0.3, 0.12, 0.3, 0), SAGE, [x, 0.78, z]);
        }
    }
}

const SHELTERS = [
    [29.65, -15.6],
    [29.65, -13.6],
    [29.65, -11.4],
    [29.65, -9.6],
    [29.65, -7.6],
] as const;
function addShelters(put: Put): void {
    for (const [x, z] of SHELTERS) {
        addBox(put, SAGE, [x - 0.16, x + 0.16], [0.42, 0.455], [z - 0.5, z + 0.5]);
        for (const end of [-0.44, 0.44]) {
            addBox(put, METAL, [x + 0.1, x + 0.125], [0, 0.42], [z + end - 0.012, z + end + 0.012]);
        }
        addBox(put, TIMBER, [x + 0.02, x + 0.09], [0.08, 0.11], [z - 0.3, z + 0.3]);
        addBox(put, TIMBER, [x + 0.04, x + 0.07], [0, 0.08], [z - 0.26, z + 0.26]);
    }
}

export function addEasternGateway(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addPillars(put);
    addShelters(put);
}

export const easternGatewayFootprints = (): readonly Flat[] => [
    ...SHELTERS.map(([x, z]) => rectangle([x, x + 0.14], [z - 0.45, z + 0.45]).flat()),
    ...PILLARS.x.flatMap((x) =>
        PILLARS.z.map((z) => rectangle([x - 0.1, x + 0.1], [z - 0.1, z + 0.1]).flat()),
    ),
];
