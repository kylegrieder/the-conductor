export const LONGEST_QUESTION = 300;

export type SceneAction =
    | { readonly kind: 'fly'; readonly ride: string }
    | { readonly kind: 'time'; readonly at: number }
    | { readonly kind: 'route'; readonly rides: readonly string[] };

export type StopReason = 'off_topic' | 'visitor_limit' | 'busy' | 'budget_spent' | 'unavailable';

export type GuideEvent =
    | { readonly type: 'step'; readonly tool: string; readonly detail: string }
    | { readonly type: 'scene'; readonly action: SceneAction }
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
    // The share of today's budget that is spent, from 0 to 1.
    readonly usedToday?: number;
}
