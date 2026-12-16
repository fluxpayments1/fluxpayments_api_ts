import { ResponseBodyBase } from "./ResponseBodyBase";

/** setMerchantCryptoEnabledWeb (change ticket #232): the merchant and its crypto switch as now stored. */
export interface SetMerchantCryptoEnabledResult {
    ok: boolean;
    merchantId: number | null;
    /** Off unless the server says true. */
    cryptoEnabled: boolean;
}

export class SetMerchantCryptoEnabledResponse extends ResponseBodyBase {
    private result: SetMerchantCryptoEnabledResult = { ok: false, merchantId: null, cryptoEnabled: false };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SetMerchantCryptoEnabledResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: !!p.ok,
            merchantId: p.merchantId != null ? Number(p.merchantId) : null,
            cryptoEnabled: p.cryptoEnabled === true,
        };
        return this;
    }

    public getClientReturnValue(): SetMerchantCryptoEnabledResult {
        return this.result;
    }
}
