import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body for getCaptureFormCardsWeb (change ticket fluxpayments1/flux_container#124):
 * {"paymentLinkId": 123, "page": 1, "pageSize": 25}.
 *
 * `page` starts at 1; `pageSize` defaults to 25 and is capped at 100 by the server.
 * The values arrive through `loadClientData` (CMMT.fetch builds the request with no
 * constructor arguments), the same mechanism GetTransactionMetricsRequest uses.
 */
export class GetCaptureFormCardsRequest extends RequestBodyBase {
    private paymentLinkId?: number;
    private page?: number;
    private pageSize?: number;

    constructor() {
        super();
    }

    public loadClientData(paymentLinkId?: number, page?: number, pageSize?: number): void {
        this.paymentLinkId = paymentLinkId;
        this.page = page;
        this.pageSize = pageSize;
    }

    public getRequestAsString(): string {
        return JSON.stringify({ paymentLinkId: this.paymentLinkId, page: this.page, pageSize: this.pageSize });
    }
}
