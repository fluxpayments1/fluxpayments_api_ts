import { ResponseBodyBase } from "./ResponseBodyBase";

/** setMerchantCardImportEnabledWeb: the merchant and its card import switch as now stored. */
export interface SetMerchantCardImportEnabledResult {
    ok: boolean;
    merchantId: number | null;
    /** Off unless the server says true. */
    cardImportEnabled: boolean;
}

export class SetMerchantCardImportEnabledResponse extends ResponseBodyBase {
    private result: SetMerchantCardImportEnabledResult = { ok: false, merchantId: null, cardImportEnabled: false };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SetMerchantCardImportEnabledResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: !!p.ok,
            merchantId: p.merchantId != null ? Number(p.merchantId) : null,
            cardImportEnabled: p.cardImportEnabled === true,
        };
        return this;
    }

    public getClientReturnValue(): SetMerchantCardImportEnabledResult {
        return this.result;
    }
}
