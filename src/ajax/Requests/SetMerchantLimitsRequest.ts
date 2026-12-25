import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of setMerchantLimitsWeb (platform admins only, server-gated; change ticket #219): a
 * business's daily card authorization cap and request-budget multiplier, and whether every new card
 * needs the person check (change ticket #355). The TARGET is the act-as-resolved merchant of the
 * request; `merchantId` is a required cross-check. Leave a field undefined to keep it as stored.
 * `dailyAuthLimit` 0 = back to the default; `requestLimitMultiplier` 1 = the default, 0 = no request
 * budgets; `personCheckAlways` false = only while the business is being card-tested (the default).
 */
export class SetMerchantLimitsRequest extends RequestBodyBase {
    private merchantId?: number;
    private dailyAuthLimit?: number;
    private requestLimitMultiplier?: number;
    private personCheckAlways?: boolean;

    constructor() { super(); }

    public loadClientData(merchantId?: number, dailyAuthLimit?: number, requestLimitMultiplier?: number, personCheckAlways?: boolean) {
        this.merchantId = merchantId;
        this.dailyAuthLimit = dailyAuthLimit;
        this.requestLimitMultiplier = requestLimitMultiplier;
        this.personCheckAlways = personCheckAlways;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.merchantId !== undefined && this.merchantId !== null) body.merchantId = this.merchantId;
        if (this.dailyAuthLimit !== undefined && this.dailyAuthLimit !== null) body.dailyAuthLimit = this.dailyAuthLimit;
        if (this.requestLimitMultiplier !== undefined && this.requestLimitMultiplier !== null) body.requestLimitMultiplier = this.requestLimitMultiplier;
        if (this.personCheckAlways !== undefined && this.personCheckAlways !== null) body.personCheckAlways = this.personCheckAlways;
        return JSON.stringify(body);
    }
}
