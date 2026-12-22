import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * Answer of manageFraudRulesWeb (Flux Guard, change ticket #309). `data` is the overview (rules,
 * lists, settings, catalog, history) or, for tryPayment, `{ result }`. A refusal is `ok: false` with
 * a `message` to show as written; `reason` `changed` = somebody else changed that rule since it was
 * read, so read the overview again. Each rule carries `updatedAt` (epoch milliseconds, to send back
 * with a change) and, when the server can't read it any more, `needsFixing` = the sentence to show
 * and no `when` (it is not checking payments, and can only be switched Off or deleted).
 */
export interface ManageFraudRulesResult {
    ok: boolean;
    reason: string | null;
    message: string | null;
    /** This login may change the rules (FRAUD_RULE UPDATE). */
    canChange: boolean;
    data: any;
    /** List entries that were not added, each with why. */
    rejected: { value: string; why: string }[];
}

export class ManageFraudRulesResponse extends ResponseBodyBase {
    private result: ManageFraudRulesResult = { ok: false, reason: null, message: null, canChange: false, data: null, rejected: [] };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ManageFraudRulesResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: p.ok === true,
            reason: p.reason != null ? String(p.reason) : null,
            message: p.message != null ? String(p.message) : null,
            canChange: p.canChange === true,
            data: p.data && typeof p.data === "object" ? p.data : null,
            rejected: Array.isArray(p.rejected) ? p.rejected : [],
        };
        return this;
    }

    public getClientReturnValue(): ManageFraudRulesResult {
        return this.result;
    }
}
