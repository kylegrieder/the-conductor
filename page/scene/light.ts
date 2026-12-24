export type Rgb = readonly [r: number, g: number, b: number];

export interface Light {
    readonly sunColour: Rgb;
    readonly sunStrength: number;
    readonly fill: Rgb;
    readonly bounce: Rgb;
    readonly fillStrength: number;
    readonly zenith: Rgb;
    readonly horizon: Rgb;
    readonly exposure: number;
    readonly night: number;
}

interface Setting extends Omit<Light, 'night'> {
    readonly altitude: number;
}

// The table is tuned in sRGB, but the renderer mixes and lights in linear colour.
function linear(hex: number): Rgb {
    const channel = (shift: number) => {
        const value = ((hex >> shift) & 255) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    return [channel(16), channel(8), channel(0)];
}

type Row = readonly [
    altitude: number,
    sunColour: number,
    sunStrength: number,
    fill: number,
    bounce: number,
    fillStrength: number,
    zenith: number,
    horizon: number,
    exposure: number,
];

function setting(row: Row): Setting {
    const [altitude, sunColour, sunStrength, fill, bounce] = row;
    const [, , , , , fillStrength, zenith, horizon, exposure] = row;
    return {
        altitude,
        sunColour: linear(sunColour),
        sunStrength,
        fill: linear(fill),
        bounce: linear(bounce),
        fillStrength,
        zenith: linear(zenith),
        horizon: linear(horizon),
        exposure,
    };
}

const NIGHT = setting([-14, 0xff7a3c, 0, 0x5876b8, 0x1d2a33, 0.42, 0x040a18, 0x0d2030, 1.15]);
const HIGH_SUN = setting([25, 0xffeacb, 5.4, 0xbcd7f5, 0x8d8069, 1.5, 0x3b82cb, 0xc3dbe8, 0.86]);
// Ordered by sun altitude, from NIGHT to HIGH_SUN.
const SETTINGS: readonly Setting[] = [
    NIGHT,
    setting([-6, 0xff7a3c, 0, 0x7580c8, 0x3a3345, 0.62, 0x142247, 0x6d4a5e, 1.1]),
    setting([-1, 0xff7a3c, 0, 0xb0a2cc, 0x6d5450, 1.35, 0x33518c, 0xe8955f, 1.15]),
    setting([3, 0xff9448, 6.5, 0xb9b0cf, 0x8d6a50, 1.75, 0x4a75b0, 0xf3b27c, 1.2]),
    setting([10, 0xffbf7e, 6.2, 0xb3c6e6, 0x8a735a, 1.5, 0x4688c8, 0xe6d3b6, 1.0]),
    HIGH_SUN,
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function blend(from: Setting, to: Setting, share: number): Omit<Light, 'night'> {
    const mix = (a: number, b: number) => a + (b - a) * share;
    const colour = (a: Rgb, b: Rgb): Rgb => [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])];
    return {
        sunColour: colour(from.sunColour, to.sunColour),
        sunStrength: mix(from.sunStrength, to.sunStrength),
        fill: colour(from.fill, to.fill),
        bounce: colour(from.bounce, to.bounce),
        fillStrength: mix(from.fillStrength, to.fillStrength),
        zenith: colour(from.zenith, to.zenith),
        horizon: colour(from.horizon, to.horizon),
        exposure: mix(from.exposure, to.exposure),
    };
}

export function lightAt(sunAltitude: number): Light {
    const above = SETTINGS.findIndex((entry) => entry.altitude >= sunAltitude);
    const index = above === -1 ? SETTINGS.length - 1 : Math.max(above, 1);
    const from = SETTINGS[index - 1] ?? NIGHT;
    const to = SETTINGS[index] ?? HIGH_SUN;
    const share = clamp((sunAltitude - from.altitude) / (to.altitude - from.altitude));
    return { ...blend(from, to, share), night: clamp((1.5 - sunAltitude) / 7) };
}
