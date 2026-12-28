export function liveRide(
    over: {
        id?: string;
        status?: string;
        wait?: number | null;
        forecast?: { time: string; waitTime: number }[];
    } = {},
): unknown {
    const { id = 'ride-1', status = 'OPERATING', wait = 10, forecast } = over;
    return {
        id,
        name: `Invented Ride ${id}`,
        entityType: 'ATTRACTION',
        status,
        queue: { STANDBY: { waitTime: wait } },
        forecast,
    };
}

export function livePayload(liveData: readonly unknown[]): unknown {
    return { liveData };
}

export function historyPayload(entities: readonly unknown[]): unknown {
    return { entities, next: null };
}

export function trafficPayload(at: number) {
    const begin = { beginLocationName: 'LINCOLN', beginRoute: 'I-5', beginPostmile: '38.48' };
    const end = { endLocationName: '55 FWY', endPostmile: '29.38' };
    const traveltimeTimestamp = { traveltimeEpoch: String(at / 1000) };
    const traveltime = { calculatedTraveltime: '546', traveltimeTimestamp };
    return {
        data: [{ tt: { location: { travelFlowDirection: 'South', begin, end }, traveltime } }],
    };
}

export function parkyWaits(
    rides: readonly { ride_id: string; status?: string; wait_minutes?: number | null }[],
    over: { data_status?: string; data_age_seconds?: number } = {},
): unknown {
    return {
        data_status: 'live',
        data_age_seconds: 2,
        ...over,
        rides: rides.map((ride) => ({
            name: 'Invented Ride',
            type: 'ride',
            status: 'OPERATING',
            wait_minutes: 10,
            ...ride,
        })),
    };
}

export function parkyShows(
    shows: readonly { name: string; starts: readonly string[]; type?: string }[],
): unknown {
    return {
        shows: shows.map(({ name, starts, type = 'show' }) => ({
            name,
            type,
            times: starts.map((start_at) => ({ start_at, kind: 'Performance Time' })),
        })),
    };
}

export function parkyCrowds(days: readonly (readonly [date: string, level: number])[]): unknown {
    return {
        days: days.map(([date, level]) => ({
            date,
            crowd_level: level,
            level_low: Math.max(level - 1, 1),
            level_high: Math.min(level + 1, 10),
        })),
    };
}
