import { ResponseBodyBase } from "./ResponseBodyBase";

export interface ReviewHeldPaymentResult {
    /** The answer was carried out (the money taken, or the hold released). */
    ok: boolean;
    /** A plain sentence to show as written, whether ok or not. */
    message: string | null;
    /** The payment's status now: FINALIZED (approved), FAILED (rejected) or ON_HOLD (nothing changed). */
    approvalStatus: string | null;
}

/** Answer of reviewHeldPaymentWeb. A refusal is HTTP 200 with ok false and a message. */
export class ReviewHeldPaymentResponse extends ResponseBodyBase {
    private result: ReviewHeldPaymentResult = { ok: false, message: null, approvalStatus: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ReviewHeldPaymentResponse {
        const p = JSON.parse(jsonString) || {};
        this.result = {
            ok: p.ok === true,
            message: p.message != null ? String(p.message) : null,
            approvalStatus: p.approvalStatus != null && p.approvalStatus !== "" ? String(p.approvalStatus) : null,
        };
        return this;
    }

    public getClientReturnValue(): ReviewHeldPaymentResult {
        return this.result;
    }
}
