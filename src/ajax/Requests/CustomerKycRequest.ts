import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of getCustomerKycWeb and createIdCheckLinkWeb (Flux Guard KYC, change ticket #309):
 * `{customerId}`, a customer of the business being viewed. The business is never sent: the server
 * uses the viewed (act-as-resolved) business.
 */
export class CustomerKycRequest extends RequestBodyBase {
    private customerId?: number;

    constructor() { super(); }

    public loadClientData(customerId?: number) {
        this.customerId = customerId;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.customerId !== undefined && this.customerId !== null) body.customerId = this.customerId;
        return JSON.stringify(body);
    }
}
