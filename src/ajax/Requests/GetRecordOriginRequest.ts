import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body for getRecordOriginWeb (change ticket fluxpayments1/flux_container#225):
 * {"objectType":"payment_link","id":123}. objectType is the record's snake_case type
 * (transaction, payment_link, account, product, business, discount, tax_rates,
 * recurring_transaction, virtual_terminal, payment_method_on_file).
 */
export class GetRecordOriginRequest extends RequestBodyBase {
    private objectType?: string;
    private id?: number;

    constructor() {
        super();
    }

    public loadClientData(objectType?: string, id?: number): void {
        this.objectType = objectType;
        this.id = id;
    }

    public getRequestAsString(): string {
        return JSON.stringify({ objectType: this.objectType, id: this.id });
    }
}
