import { describe, expect, it } from 'vitest';

import { listenForTaps, pickRide, type Spot } from '../page/scene/pick';

const spot = (id: string, x: number, foot: number, top: number, extra = {}): Spot => ({
    id,
    foot: { x, y: foot },
    top: { x, y: top },
    radius: 10,
    standing: true,
    ...extra,
});

describe('picking a ride', () => {
    const near = spot('near', 100, 300, 200);
    const far = spot('far', 140, 300, 280);

    it('takes the closest column to the tap', () => {
        expect(pickRide({ x: 104, y: 230 }, [far, near])).toBe('near');
        expect(pickRide({ x: 133, y: 290 }, [far, near])).toBe('far');
    });

    it('ignores a tap on open ground', () => {
        expect(pickRide({ x: 400, y: 100 }, [near, far])).toBeUndefined();
    });

    it('prefers the label under the tap to a column behind it', () => {
        const labelled = spot('labelled', 100, 600, 500, {
            label: { left: 60, top: 180, right: 160, bottom: 224 },
        });
        expect(pickRide({ x: 100, y: 210 }, [near, labelled])).toBe('labelled');
    });

    it('follows a column that leans away from the middle of the screen', () => {
        const leaning = spot('leaning', 300, 400, 200, { top: { x: 370, y: 200 } });
        const upright = spot('upright', 400, 400, 180);
        expect(pickRide({ x: 370, y: 202 }, [upright, leaning])).toBe('leaning');
    });

    it('reaches the edge of a column seen from close by', () => {
        const wide = spot('wide', 100, 300, 200, { radius: 51 });
        expect(pickRide({ x: 148, y: 250 }, [wide])).toBe('wide');
        expect(pickRide({ x: 155, y: 250 }, [wide])).toBeUndefined();
    });

    it('can insist on touching the column itself', () => {
        expect(pickRide({ x: 125, y: 250 }, [near])).toBe('near');
        expect(pickRide({ x: 125, y: 250 }, [near], true)).toBeUndefined();
        expect(pickRide({ x: 108, y: 250 }, [near], true)).toBe('near');
    });

    it('finds a closed ride by its spot, unless told to touch a column', () => {
        const closed = spot('closed', 100, 300, 300, { standing: false });
        expect(pickRide({ x: 100, y: 300 }, [closed])).toBe('closed');
        expect(pickRide({ x: 100, y: 300 }, [closed], true)).toBeUndefined();
        const label = { left: 60, top: 240, right: 140, bottom: 284 };
        expect(pickRide({ x: 100, y: 260 }, [{ ...closed, label }], true)).toBe('closed');
    });
});

describe('listening for taps', () => {
    function setup() {
        const target = new EventTarget();
        const taps: { x: number; y: number }[] = [];
        const stop = listenForTaps(target, (point) => taps.push(point));
        const send = (type: string, x: number, y: number, pointerId = 1, button = 0) =>
            target.dispatchEvent(
                Object.assign(new Event(type), { clientX: x, clientY: y, pointerId, button }),
            );
        const lift = (x: number, y: number, pointerId = 1, button = 0) => {
            send('pointerup', x, y, pointerId, button);
            if (button === 0) send('click', x, y, pointerId);
        };
        return { taps, send, lift, stop };
    }

    it('hears a press that stays put, even with a slight wobble', () => {
        const { taps, send } = setup();
        send('pointerdown', 50, 60);
        send('pointermove', 53, 61);
        send('pointerup', 53, 61);
        // Phones move the focus between these two, which would take it out of the panel.
        expect(taps).toEqual([]);
        send('click', 53, 61);
        expect(taps).toEqual([{ x: 53, y: 61 }]);
    });

    it('ignores a drag that ends where it began', () => {
        const { taps, send, lift } = setup();
        send('pointerdown', 50, 60);
        send('pointermove', 150, 60);
        send('pointermove', 50, 60);
        lift(50, 60);
        expect(taps).toEqual([]);
    });

    it('ignores pinches and the right button', () => {
        const { taps, send, lift } = setup();
        send('pointerdown', 50, 60);
        send('pointerdown', 90, 60, 2);
        lift(90, 60, 2);
        lift(50, 60);
        send('pointerdown', 50, 60, 1, 2);
        lift(50, 60, 1, 2);
        expect(taps).toEqual([]);
        send('pointerdown', 50, 60);
        lift(50, 60);
        expect(taps).toHaveLength(1);
    });

    it('forgets a press the browser takes away, and stops when told', () => {
        const { taps, send, lift, stop } = setup();
        send('pointerdown', 50, 60);
        send('pointercancel', 50, 60);
        lift(50, 60);
        stop();
        send('pointerdown', 50, 60);
        lift(50, 60);
        expect(taps).toEqual([]);
    });
});
