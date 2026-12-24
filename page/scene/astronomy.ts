export type Vec3 = readonly [x: number, y: number, z: number];

export interface Sky {
    readonly sun: { readonly altitude: number; readonly direction: Vec3 };
    readonly moon: { readonly altitude: number; readonly direction: Vec3; readonly lit: number };
}

interface Equatorial {
    readonly rightAscension: number;
    readonly declination: number;
}

const LATITUDE = 33.8105;
const LONGITUDE = -117.919;
const RAD = Math.PI / 180;
const TILT = RAD * 23.4397;
const DAY_MS = 86_400_000;
// Days from the Unix epoch to noon on January 1, 2000.
const J2000_DAYS = 10_957.5;

function place({ rightAscension, declination }: Equatorial, days: number) {
    const hourAngle = RAD * (280.16 + 360.9856235 * days) + RAD * LONGITUDE - rightAscension;
    const latitude = RAD * LATITUDE;
    const altitude = Math.asin(
        Math.sin(latitude) * Math.sin(declination) +
            Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    );
    const azimuth = Math.atan2(
        Math.sin(hourAngle),
        Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
    );
    // Scene axes are x east, y up and z south, while this azimuth runs west from south.
    const direction: Vec3 = [
        -Math.sin(azimuth) * Math.cos(altitude),
        Math.sin(altitude),
        Math.cos(azimuth) * Math.cos(altitude),
    ];
    return { altitude: altitude / RAD, direction };
}

function sunLongitude(days: number): number {
    const anomaly = RAD * (357.5291 + 0.98560028 * days);
    const centre = RAD * (1.9148 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
    return anomaly + centre + RAD * 102.9372 + Math.PI;
}

function equatorial(longitude: number, latitude: number): Equatorial {
    return {
        rightAscension: Math.atan2(
            Math.sin(longitude) * Math.cos(TILT) - Math.tan(latitude) * Math.sin(TILT),
            Math.cos(longitude),
        ),
        declination: Math.asin(
            Math.sin(latitude) * Math.cos(TILT) +
                Math.cos(latitude) * Math.sin(TILT) * Math.sin(longitude),
        ),
    };
}

export function skyAt(ms: number): Sky {
    const days = ms / DAY_MS - J2000_DAYS;
    const sun = sunLongitude(days);
    const moonLongitude =
        RAD * (218.316 + 13.176396 * days) +
        RAD * 6.289 * Math.sin(RAD * (134.963 + 13.064993 * days));
    const moonLatitude = RAD * 5.128 * Math.sin(RAD * (93.272 + 13.22935 * days));
    return {
        sun: place(equatorial(sun, 0), days),
        moon: {
            ...place(equatorial(moonLongitude, moonLatitude), days),
            lit: (1 - Math.cos(moonLongitude - sun)) / 2,
        },
    };
}
