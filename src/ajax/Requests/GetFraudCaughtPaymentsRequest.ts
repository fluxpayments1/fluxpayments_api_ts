import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Options of getFraudCaughtPaymentsWeb (Flux Guard, change ticket #309): the payments the business's
 * rules caught. `result` all | block | watch | verify | hold | review (default all; hold = the payments
 * a Hold for review rule held, waiting or answered; review = every payment still waiting for an
 * answer, whatever its age, the one that cancels soonest first), `days` (default 30, at most 90),
 * `limit` (default 50, at most 200). The business is never sent: the server uses the viewed
 * (act-as-resolved) business.
 */
export interface GetFraudCaughtPaymentsOpts {
    result?: "all" | "block" | "watch" | "verify" | "hold" | "review";
    days?: number;
    limit?: number;
}

/** Body of getFraudCaughtPaymentsWeb. Only the keys the caller supplied are sent. */
export class GetFraudCaughtPaymentsRequest extends RequestBodyBase {
    private opts: GetFraudCaughtPaymentsOpts = {};

    constructor() { super(); }

    public loadClientData(opts?: GetFraudCaughtPaymentsOpts) {
        this.opts = opts || {};
        return this;
    }

    public getRequestAsString(): string {
        const o: any = this.opts || {};
        const body: any = {};
        for (const k of ["result", "days", "limit"]) {
            if (o[k] !== undefined && o[k] !== null) body[k] = o[k];
        }
        return JSON.stringify(body);
    }
}
