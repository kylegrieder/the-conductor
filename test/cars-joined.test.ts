import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { geodesic, quonset, tirestack } from '../page/scene/california-models';
import { addCampusDetails } from '../page/scene/campus-details';
import { addCandyBar, addCart } from '../page/scene/campus-props';
import { addJunkyardGate, addRouteShields } from '../page/scene/cars-signs';
import type { Pieces, Put } from '../page/scene/pieces';
import { addRadiatorSprings } from '../page/scene/radiator-springs';
import { addRoute66 } from '../page/scene/route-66';
import { addMotelSign, addRouteSigns } from '../page/scene/route-66-signs';
import { flickering, floating, partsOf, type Part } from './parts';

const alone = (model: (put: Put) => void) => (pieces: Pieces) => model(pieces.group(0, 0));
const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ['shops of Radiator Springs', addRadiatorSprings],
    ['signs', addRouteSigns],
    ["gate of Mater's yard", addJunkyardGate],
    ['road shields', addRouteShields],
    ['shawarma cart', addCart],
    ['candy bar', addCandyBar],
    ['steel hut', alone(quonset)],
    ['painted dome', alone(geodesic)],
    ['stack of tyres', alone(tirestack)],
];
const middle = ({ box }: Part) => box.getCenter(new Vector3());
const near = (parts: readonly Part[], x: number, z: number, reach: number) =>
    parts.filter((part) => {
        const at = middle(part);
        return Math.hypot(at.x - x, at.z - z) < reach;
    });
const coloursOf = (parts: readonly Part[]) => new Set(parts.map(({ colour }) => colour));

describe('the models of Route 66', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const spots = floating(partsOf(draw)).map((part) =>
            middle(part)
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        expect(flickering(partsOf(draw), 0.02)).toEqual([]);
    });

    it('keep the poles along the street clear of the motel sign', () => {
        const sign = partsOf(addMotelSign);
        const poles = partsOf(addRoute66).filter(
            ({ colour, box }) => colour === '7a5236' && box.max.y > 0.8,
        );
        expect(poles.length).toBeGreaterThan(10);
        const touching = poles.filter(({ box }) =>
            sign.some((part) => part.box.intersectsBox(box)),
        );
        expect(touching.map((part) => middle(part).toArray())).toEqual([]);
    });

    it('fly a striped flag and hold up a peace sign', () => {
        const parts = partsOf(addRouteSigns);
        const flag = near(parts, -1.62, 34.12, 0.4);
        for (const colour of ['b3342c', 'f2f0ea', '2c3f78'])
            expect(coloursOf(flag)).toContain(colour);
        const sign = near(parts, -3.62, 32.72, 0.2).filter(({ colour }) => colour === 'b06ae0');
        expect(sign.length).toBeGreaterThan(12);
    });

    it("light the garage front, and the edge of the curios shop's porch", () => {
        const parts = partsOf(addRadiatorSprings);
        expect(coloursOf(near(parts, 4.86, 39.2, 0.4))).toContain('3fd08a');
        expect(coloursOf(near(parts, 3.52, 37.3, 1))).toContain('ffb54a');
    });

    it('paint every pane of the dome', () => {
        expect(coloursOf(partsOf(alone(geodesic)))).toContain('painted');
    });
});

describe('the details of Avengers Campus', () => {
    const parts = partsOf(addCampusDetails);

    it('stand one enormous can under the beams of the tasting lab', () => {
        const lab = near(parts, 9.45, 26.32, 0.6);
        const can = lab.filter(({ colour }) => colour === 'cfd4d6' || colour === 'e07a1f');
        expect(can.length).toBeGreaterThan(1);
        expect(lab.filter(({ box }) => box.min.y > 0.4).length).toBeGreaterThan(8);
    });

    it('put a white web on the red corner of the workshop', () => {
        const web = near(parts, 4.99, 28.02, 0.1);
        expect(coloursOf(web)).toEqual(new Set(['a01a24', 'f2f4f4']));
    });
});
