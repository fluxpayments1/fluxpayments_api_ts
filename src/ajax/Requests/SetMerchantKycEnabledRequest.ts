import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of setMerchantKycEnabledWeb (platform admins only, server-gated; change ticket #309): turns
 * KYC (shopper ID checks for Flux Guard) on or off for one business. Like the 3-D Secure switch,
 * the TARGET is the act-as-resolved merchant of the request and `merchantId` is only a cross-check.
 */
export class SetMerchantKycEnabledRequest extends RequestBodyBase {
    private merchantId?: number;
    private kycEnabled?: boolean;

    constructor() { super(); }

    public loadClientData(merchantId?: number, kycEnabled?: boolean) {
        this.merchantId = merchantId;
        this.kycEnabled = kycEnabled;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.merchantId !== undefined && this.merchantId !== null) body.merchantId = this.merchantId;
        if (this.kycEnabled !== undefined && this.kycEnabled !== null) body.kycEnabled = this.kycEnabled;
        return JSON.stringify(body);
    }
}
