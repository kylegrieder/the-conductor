export const LONGEST_QUESTION = 300;

export type SceneAction =
    | { readonly kind: 'fly'; readonly ride: string }
    | { readonly kind: 'time'; readonly at: number }
    | { readonly kind: 'route'; readonly rides: readonly string[] };

export interface GuidePlan {
    readonly day: 'today' | 'tomorrow';
    readonly stops: readonly {
        readonly ride: string;
        readonly at: number;
        readonly wait: number;
        // What is keeping it from running at the moment, if anything is.
        readonly trouble?: 'down' | 'closed' | undefined;
    }[];
    // When the last ride is expected to be over.
    readonly end: number;
    // Rides that were asked for but have no forecast, or no longer fit.
    readonly left: readonly string[];
}

export type StopReason =
    | 'off_topic'
    | 'visitor_limit'
    | 'busy'
    | 'budget_spent'
    | 'unavailable'
    // Only the page says this one, when the visitor does not finish the human check.
    | 'unchecked';

export const SESSION_HEADER = 'Guide-Session';

export type GuideEvent =
    | { readonly type: 'step'; readonly tool: string; readonly detail: string }
    | { readonly type: 'scene'; readonly action: SceneAction }
    | { readonly type: 'plan'; readonly plan: GuidePlan }
    | { readonly type: 'text'; readonly delta: string }
    | { readonly type: 'done' }
    | { readonly type: 'stopped'; readonly reason: StopReason };

export interface GuideQuestion {
    readonly question: string;
    // The moment shown on the visitor's timeline, which "now" in a question may not mean.
    readonly viewingAt: number;
    readonly turnstileToken?: string;
}

export interface GuideStatus {
    readonly open: boolean;
    readonly siteKey?: string;
    // Hosting holds an answer back until it is complete, so questions skip it.
    readonly askUrl?: string;
    // The share of today's budget that is spent, from 0 to 1.
    readonly usedToday?: number;
}
