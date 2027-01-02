import { BoxGeometry, PlaneGeometry, SphereGeometry } from 'three';

import type { Dress } from './room';
import { addCave, addDrip, addLantern, alternate, arch, floor, grain } from './room-scenery';
import { noise } from './rock-shapes';

const concrete = grain('#8b8680', '#9a958d');

export const PASSAGES = {
    // Under the boardwalk, among the posts that carry it
    boardwalk: {
        ambient: '#4c5a70',
        build(stage) {
            stage.wall({ section: arch(0.42, 0.52), paint: grain('#4f6480', '#5d7390') });
            stage.wall({ section: floor(0.42), paint: concrete });
            for (let along = 0.2; along < stage.length; along += 0.4) {
                const put = stage.glow(along, 0.0001, 0.47);
                put(new BoxGeometry(0.03, 0.01, 0.4), '#ff3a2a', [0, 0, 0]);
                stage.lamp(along, 0, 0.4, { colour: '#ff4030', reach: 0.8 });
            }
        },
    },
    // Through the backs of buildings, where guests see little but a lamp now and then
    passage: {
        ambient: '#2c2c30',
        build(stage) {
            stage.wall({ section: arch(0.42, 0.72), paint: concrete });
            stage.wall({ section: floor(0.42), paint: grain('#4b443c', '#5c5348') });
            for (let along = 0.35; along < stage.length; along += 1.1) {
                addLantern(stage, along, 0.36, 0.5, 1.1);
            }
        },
    },
    // A cavern in deep blue, with small windows on the party at the end of Tiana's Bayou Adventure
    bayou: {
        ambient: '#15304a',
        build(stage) {
            addCave(stage, { half: 0.5, high: 0.85 }, grain('#3f6f86', '#2f5570'));
            for (let along = 0.6; along < stage.length; along += 1.1) {
                stage.lamp(along, -0.2, 0.7, { colour: '#2f8fd0', reach: 1.2, power: 1.2 });
            }
            [0.9, 1.5, 2.1].forEach((along, i) => {
                const put = stage.glow(along, 0.39, 0.34);
                put(new PlaneGeometry(0.34, 0.2), '#3b2350', [0, 0, 0]);
                for (let k = 0; k < 7; k++) {
                    const colour = ['#ff6fb5', '#b36bff', '#ffc860', '#62e0a0'][(i + k) % 4];
                    const at = [noise(i, k) * 0.28 - 0.14, noise(k, i) * 0.14 - 0.07, 0.006];
                    const [x = 0, y = 0, z = 0] = at;
                    put(new SphereGeometry(0.016 + 0.014 * noise(k, 3), 7, 5), colour ?? '#fff', [
                        x,
                        y,
                        z,
                    ]);
                }
                stage.lamp(along, 0.25, 0.36, { colour: '#d070ff', reach: 0.7, power: 1.4 });
            });
        },
    },
    // A short turn through the rock on the way to Bear Creek
    hollow: {
        ambient: '#33241c',
        build(stage) {
            addCave(stage, { half: 0.33, high: 0.5 }, grain('#a5694a', '#7f4b36'));
            alternate(stage, 0.6, (along, side) => addLantern(stage, along, side * 0.25, 0.3, 0.9));
            alternate(stage, 0.35, (along, side, i) =>
                addDrip(
                    stage.place(along, side * 0.16, 0.5),
                    '#8a5440',
                    0.08 + 0.05 * noise(i, 2),
                    0.03,
                ),
            );
        },
    },
    // Where a river runs through the rock
    grotto: {
        ambient: '#2a2c30',
        build(stage) {
            addCave(stage, { half: 0.34, high: 0.56 }, grain('#9c7a5c', '#6f5544'));
            stage.wall({ section: floor(0.3, 0.005), paint: grain('#2f6f86', '#3c8298') });
            alternate(stage, 0.9, (along, side) =>
                addLantern(stage, along, side * 0.27, 0.34, 1.1),
            );
            alternate(stage, 0.5, (along, side, i) =>
                addDrip(
                    stage.place(along, side * 0.2, 0.52),
                    '#7d6350',
                    0.06 + 0.07 * noise(i, 5),
                    0.03,
                ),
            );
        },
    },
    // Down the throat of Monstro, between his ribs
    whale: {
        ambient: '#3a1c24',
        build(stage) {
            stage.wall({
                section: arch(0.3, 0.5),
                paint: (along) => (Math.sin(along * 21) > 0.55 ? '#c98a86' : '#8a3440'),
                rough: 0.08,
            });
            stage.wall({ section: floor(0.3, 0.005), paint: grain('#22506a', '#2c6480') });
            for (let along = 0.3; along < stage.length; along += 0.8) {
                stage.lamp(along, 0, 0.36, { colour: '#ff8a7a', reach: 0.9, power: 0.9 });
            }
        },
    },
} as const satisfies Record<string, Dress>;
