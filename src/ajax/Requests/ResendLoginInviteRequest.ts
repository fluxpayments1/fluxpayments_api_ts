import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of resendLoginInviteWeb (Flux admins only, server-gated; change ticket #76): send a new
 * set-password link to a user who has not set a password yet. `macId` is the user's row on the
 * business being viewed (the act-as-resolved merchant); `merchantId` is a cross-check against
 * that context, never a selector.
 */
export class ResendLoginInviteRequest extends RequestBodyBase {
    private macId?: number;
    private merchantId?: number;

    constructor() { super(); }

    public loadClientData(macId?: number, merchantId?: number) {
        this.macId = macId;
        this.merchantId = merchantId;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.macId !== undefined && this.macId !== null) body.macId = this.macId;
        if (this.merchantId !== undefined && this.merchantId !== null) body.merchantId = this.merchantId;
        return JSON.stringify(body);
    }
}
