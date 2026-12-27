export interface Cycle {
    // Seconds from setting off to stopping, and then until it sets off again.
    readonly run: number;
    readonly rest: number;
    // Seconds that it takes to reach full speed, and to slow down.
    readonly ramp: number;
}

export interface Clock {
    // From 0 at rest to 1 at full speed.
    power: number;
    // How many seconds at full speed would have taken the ride as far as it has gone.
    turned: number;
}

// Written into `clock`, so that nothing is made for each frame.
export function cycleAt({ run, rest, ramp }: Cycle, seconds: number, clock: Clock): Clock {
    const lap = run + rest;
    const laps = Math.floor(seconds / lap);
    const into = Math.min(seconds - laps * lap, run);
    const [up, down] = [Math.min(into, ramp), Math.max(into - (run - ramp), 0)];
    clock.power = (up - down) / ramp;
    const full = Math.max(Math.min(into, run - ramp) - ramp, 0);
    const slowing = down - (down * down) / (2 * ramp);
    clock.turned = laps * (run - ramp) + (up * up) / (2 * ramp) + full + slowing;
    return clock;
}
