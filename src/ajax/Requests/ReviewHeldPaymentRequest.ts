import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Options of reviewHeldPaymentWeb (Flux Guard "Hold for review", change ticket
 * fluxpayments1/flux_container#309): the business's answer to one payment a Hold for review rule
 * held. `approve` takes the money the bank holds; `reject` releases the hold (the card is not
 * charged). The business is never sent: the server uses the viewed (act-as-resolved) business.
 */
export interface ReviewHeldPaymentOpts {
    transactionId: number;
    answer: "approve" | "reject";
}

/** Body of reviewHeldPaymentWeb: `{"transactionId": <id>, "answer": "approve" | "reject"}`. */
export class ReviewHeldPaymentRequest extends RequestBodyBase {
    private opts: ReviewHeldPaymentOpts = { transactionId: 0, answer: "reject" };

    constructor() { super(); }

    public loadClientData(opts: ReviewHeldPaymentOpts) {
        this.opts = opts;
        return this;
    }

    public getRequestAsString(): string {
        const o: any = this.opts || {};
        const id = Number(o.transactionId);
        const answer = o.answer === "approve" ? "approve" : o.answer === "reject" ? "reject" : String(o.answer || "");
        return JSON.stringify({ transactionId: Number.isFinite(id) ? id : null, answer });
    }
}
