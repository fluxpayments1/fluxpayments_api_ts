import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of setMerchantCryptoEnabledWeb (Flux admins only, server-gated; change ticket #232): turns
 * crypto on or off for one business. Like the AI and wallet switches, the TARGET is the
 * act-as-resolved merchant of the request and `merchantId` is only a cross-check.
 */
export class SetMerchantCryptoEnabledRequest extends RequestBodyBase {
    private merchantId?: number;
    private cryptoEnabled?: boolean;

    constructor() { super(); }

    public loadClientData(merchantId?: number, cryptoEnabled?: boolean) {
        this.merchantId = merchantId;
        this.cryptoEnabled = cryptoEnabled;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.merchantId !== undefined && this.merchantId !== null) body.merchantId = this.merchantId;
        if (this.cryptoEnabled !== undefined && this.cryptoEnabled !== null) body.cryptoEnabled = this.cryptoEnabled;
        return JSON.stringify(body);
    }
}
