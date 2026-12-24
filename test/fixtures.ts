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
