import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * cardImportWeb (change ticket fluxpayments1/flux_container#243): the server's `data` as sent -
 * an import, `{imports: [...]}` or `{items: [...], total}`. Never a card number or any part of a
 * private key.
 */
export class CardImportResponse extends ResponseBodyBase {
    private data: any = null;

    constructor() { super(); }

    public setResponseJSON(jsonString: string): CardImportResponse {
        const p = JSON.parse(jsonString);
        this.data = p && p.data !== undefined ? p.data : null;
        return this;
    }

    public getClientReturnValue(): any {
        return this.data;
    }
}
