import { ResponseBodyBase } from "./ResponseBodyBase";

/** resendLoginInviteWeb: whether a new set-password link was emailed, to whom, and what to tell the admin. */
export interface ResendLoginInviteResult {
    ok: boolean;
    sent: boolean;
    macId: number | null;
    email: string | null;
    /** A sentence for the admin, e.g. "We emailed x a new link... It works for 7 days." */
    notice: string | null;
}

export class ResendLoginInviteResponse extends ResponseBodyBase {
    private result: ResendLoginInviteResult = { ok: false, sent: false, macId: null, email: null, notice: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ResendLoginInviteResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: !!p.ok,
            sent: !!p.sent,
            macId: p.macId != null ? Number(p.macId) : null,
            email: p.email ?? null,
            notice: p.notice ?? null,
        };
        return this;
    }

    public getClientReturnValue(): ResendLoginInviteResult {
        return this.result;
    }
}
