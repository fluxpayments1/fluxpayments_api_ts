import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of setMerchantCardImportEnabledWeb (Flux admins only, server-gated; change ticket
 * fluxpayments1/flux_container#243): turns card imports on or off for one business. The TARGET is
 * the act-as-resolved merchant of the request and `merchantId` is only a cross-check.
 */
export class SetMerchantCardImportEnabledRequest extends RequestBodyBase {
    private merchantId?: number;
    private cardImportEnabled?: boolean;

    constructor() { super(); }

    public loadClientData(merchantId?: number, cardImportEnabled?: boolean) {
        this.merchantId = merchantId;
        this.cardImportEnabled = cardImportEnabled;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = { cardImportEnabled: this.cardImportEnabled === true };
        if (this.merchantId !== undefined && this.merchantId !== null) body.merchantId = this.merchantId;
        return JSON.stringify(body);
    }
}
