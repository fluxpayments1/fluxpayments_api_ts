import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * Answer of createIdCheckLinkWeb (Flux Guard KYC, change ticket #309): a 7-day ID check link for one
 * customer. The token is in the link's `#` fragment: copy it for the business, never store or log it.
 */
export interface CreateIdCheckLinkResult {
    ok: boolean;
    /** no_permission | bad_request | not_found | kyc_off | already_identified | unavailable when ok is false. */
    reason: string | null;
    /** The sentence to show as written when ok is false. */
    message: string | null;
    customerId: number | null;
    /** `<ID_CHECK_BASE_URL>/id-check/#idc1...`; kept only when it starts with https:// or http://localhost. */
    url: string | null;
    /** Epoch milliseconds when the link stops working. */
    expiresAt: number | null;
}

/** Answer of createIdCheckLinkWeb. A refusal is HTTP 200 with ok false. */
export class CreateIdCheckLinkResponse extends ResponseBodyBase {
    private result: CreateIdCheckLinkResult = { ok: false, reason: null, message: null, customerId: null, url: null, expiresAt: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): CreateIdCheckLinkResponse {
        const p = JSON.parse(jsonString);
        const url = typeof p.url === "string" && (p.url.startsWith("https://") || p.url.startsWith("http://localhost"))
            ? p.url : null;
        this.result = {
            ok: p.ok === true,
            reason: p.reason != null ? String(p.reason) : null,
            message: p.message != null ? String(p.message) : null,
            customerId: p.customerId != null ? Number(p.customerId) : null,
            url,
            expiresAt: p.expiresAt != null ? Number(p.expiresAt) : null,
        };
        return this;
    }

    public getClientReturnValue(): CreateIdCheckLinkResult {
        return this.result;
    }
}
