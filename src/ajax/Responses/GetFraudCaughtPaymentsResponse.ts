import { ResponseBodyBase } from "./ResponseBodyBase";

/** One payment a rule caught. `fraudDecision` is the JSON as stored (the rule names at the time). */
export interface FraudCaughtPayment {
    id: number;
    /** Epoch milliseconds, or null. */
    createdAt: number | null;
    transactionType: string | null;
    total: number | null;
    currency: string | null;
    approvalStatus: string | null;
    /** "First Last", else the email, else null. */
    customer: string | null;
    /** block | watch | verify | hold */
    fraudOutcome: string | null;
    fraudRuleId: number | null;
    fraudDecision: string | null;
    /** A payment ON_HOLD (Hold for review): epoch milliseconds of its automatic release, else null. */
    holdReleaseAt: number | null;
    /** A subscription's renewal: rejecting it also ends the subscription. */
    renewal?: boolean;
}

export interface FraudCaughtPayments {
    /** all | block | watch | verify | hold | review */
    result: string;
    days: number;
    sinceMillis: number;
    limit: number;
    /**
     * How many of each in the window, whatever `result` the rows show. `holdDeclined`: a Hold rule
     * matched but the bank declined the card, so there was nothing to review (not counted in `hold`).
     */
    counts: { block: number; watch: number; verify: number; hold: number; holdDeclined?: number };
    /** With `review`: how many payments wait for an answer in all (the rows may show fewer). */
    waiting?: number;
    /** Newest first; with `review`, the hold that cancels soonest first. */
    rows: FraudCaughtPayment[];
}

export interface GetFraudCaughtPaymentsResult {
    ok: boolean;
    /** no_permission | bad_request when ok is false. */
    reason: string | null;
    /** The sentence to show as written when ok is false. */
    message: string | null;
    data: FraudCaughtPayments | null;
}

/** Answer of getFraudCaughtPaymentsWeb. A refusal is HTTP 200 with ok false. */
export class GetFraudCaughtPaymentsResponse extends ResponseBodyBase {
    private result: GetFraudCaughtPaymentsResult = { ok: false, reason: null, message: null, data: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): GetFraudCaughtPaymentsResponse {
        const p = JSON.parse(jsonString);
        const d = p.data && typeof p.data === "object" ? p.data : null;
        const n = (v: any) => (v != null && v !== "" && isFinite(Number(v)) ? Number(v) : null);
        const s = (v: any) => (v != null ? String(v) : null);
        const c = d && d.counts && typeof d.counts === "object" ? d.counts : {};
        this.result = {
            ok: p.ok === true,
            reason: s(p.reason),
            message: s(p.message),
            data: d ? {
                result: String(d.result || "all"),
                days: Number(d.days) || 0,
                sinceMillis: Number(d.sinceMillis) || 0,
                limit: Number(d.limit) || 0,
                counts: { block: Number(c.block) || 0, watch: Number(c.watch) || 0, verify: Number(c.verify) || 0, hold: Number(c.hold) || 0, holdDeclined: Number(c.holdDeclined) || 0 },
                waiting: n(d.waiting) ?? undefined,
                rows: (Array.isArray(d.rows) ? d.rows : []).filter((r: any) => r && typeof r === "object").map((r: any) => ({
                    id: Number(r.id),
                    createdAt: n(r.createdAt),
                    transactionType: s(r.transactionType),
                    total: n(r.total),
                    currency: s(r.currency),
                    approvalStatus: s(r.approvalStatus),
                    customer: s(r.customer),
                    fraudOutcome: s(r.fraudOutcome),
                    fraudRuleId: n(r.fraudRuleId),
                    fraudDecision: s(r.fraudDecision),
                    holdReleaseAt: typeof r.holdReleaseAt === "string" && !/^\d+$/.test(r.holdReleaseAt)
                        ? (Number.isFinite(Date.parse(r.holdReleaseAt)) ? Date.parse(r.holdReleaseAt) : null)
                        : n(r.holdReleaseAt),
                    renewal: r.renewal === true,
                })),
            } : null,
        };
        return this;
    }

    public getClientReturnValue(): GetFraudCaughtPaymentsResult {
        return this.result;
    }
}
