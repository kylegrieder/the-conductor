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
