import { ResponseBodyBase } from "./ResponseBodyBase";

/** setMerchantLimitsWeb (change ticket #219): the business's limits as now stored. */
export interface SetMerchantLimitsResult {
    ok: boolean;
    merchantId: number | null;
    /** The stored daily card authorization override; null = the platform default. */
    dailyAuthLimit: number | null;
    /** The cap that applies today; null = a sandbox business (no cap). */
    effectiveDailyAuthLimit: number | null;
    /** The stored request-budget multiplier; null = 1, 0 = no request budgets. */
    requestLimitMultiplier: number | null;
    /** Whether every new card needs the person check (change ticket #355). An older backend = false. */
    personCheckAlways: boolean;
}

export class SetMerchantLimitsResponse extends ResponseBodyBase {
    private result: SetMerchantLimitsResult = {
        ok: false, merchantId: null, dailyAuthLimit: null, effectiveDailyAuthLimit: null, requestLimitMultiplier: null,
        personCheckAlways: false,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SetMerchantLimitsResponse {
        const p = JSON.parse(jsonString);
        const num = (v: any) => (v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
        this.result = {
            ok: !!p.ok,
            merchantId: num(p.merchantId),
            dailyAuthLimit: num(p.dailyAuthLimit),
            effectiveDailyAuthLimit: num(p.effectiveDailyAuthLimit),
            requestLimitMultiplier: num(p.requestLimitMultiplier),
            personCheckAlways: p.personCheckAlways === true,
        };
        return this;
    }

    public getClientReturnValue(): SetMerchantLimitsResult {
        return this.result;
    }
}
