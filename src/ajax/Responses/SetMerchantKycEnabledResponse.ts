import { ResponseBodyBase } from "./ResponseBodyBase";

/** setMerchantKycEnabledWeb: the merchant and its KYC switch as now stored (change ticket #309). */
export interface SetMerchantKycEnabledResult {
    ok: boolean;
    merchantId: number | null;
    /** The switch as stored after the call (true = KYC on). Off unless the server says true. */
    kycEnabled: boolean;
}

export class SetMerchantKycEnabledResponse extends ResponseBodyBase {
    private result: SetMerchantKycEnabledResult = { ok: false, merchantId: null, kycEnabled: false };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SetMerchantKycEnabledResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: !!p.ok,
            merchantId: p.merchantId != null ? Number(p.merchantId) : null,
            kycEnabled: p.kycEnabled === true,
        };
        return this;
    }

    public getClientReturnValue(): SetMerchantKycEnabledResult {
        return this.result;
    }
}
