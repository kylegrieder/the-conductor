import type { Weather } from '../../shared/weather';

const PER_SECOND = 2.2;
const CLOSE = 0.004;

// The sky follows the weather over a second or so, because the timeline can leap hours at once.
export function createSkyChange() {
    let sky: Weather | undefined;
    return (weather: Weather, seconds: number, calm: boolean): Weather => {
        const share = sky && !calm ? 1 - Math.exp(-seconds * PER_SECOND) : 1;
        const from = sky ?? weather;
        const towards = (key: keyof Weather) => {
            const left = weather[key] - from[key];
            return Math.abs(left) < CLOSE ? weather[key] : from[key] + left * share;
        };
        sky = { cloud: towards('cloud'), rain: towards('rain'), wet: towards('wet') };
        return sky;
    };
}
