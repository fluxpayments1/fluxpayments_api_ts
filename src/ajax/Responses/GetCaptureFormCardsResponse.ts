import { ResponseBodyBase } from "./ResponseBodyBase";

/** One card saved through a capture form, and the customer it was saved under. */
export interface CaptureFormCard {
    /** The saved card's id. */
    id: number;
    accountId: number | null;
    /** "First Last", or null when the customer has no name on file. */
    customerName: string | null;
    customerEmail: string | null;
    /** The customer was removed (or is not this business's): show the row without a link. */
    customerRemoved: boolean;
    cardBrand: string | null;
    lastFour: string | null;
    expMonth: string | null;
    expYear: string | null;
    bankAccount: boolean;
    /** When the card was saved, epoch millis. */
    savedAt: number | null;
    /**
     * CONFIRMED, RECHECKING, EXISTING_CUSTOMER, NOT_VERIFIED, REPLACED or REMOVED. EXISTING_CUSTOMER
     * (an open-form card typed with an existing customer's email) is information only since change
     * ticket #142; an older server sends NOT_CONFIRMED for it.
     */
    state: string;
    /** The state in plain words. */
    stateLabel: string;
    defaultCard: boolean;
}

/** getCaptureFormCardsWeb: one page of the cards saved through a capture form, newest first. */
export interface CaptureFormCards {
    paymentLinkId: number | null;
    /** All cards saved through the form, every page. */
    total: number;
    /** Distinct customers those cards were saved under. */
    customers: number;
    page: number;
    pageSize: number;
    cards: CaptureFormCard[];
}

export class GetCaptureFormCardsResponse extends ResponseBodyBase {
    private result: CaptureFormCards = { paymentLinkId: null, total: 0, customers: 0, page: 1, pageSize: 25, cards: [] };

    constructor() {
        super();
    }

    /** Explicit whitelist: a key the backend adds is dropped until it is named here. */
    public setResponseJSON(jsonString: string): GetCaptureFormCardsResponse {
        const parsed = JSON.parse(jsonString);
        const text = (v: any): string | null => (v == null || v === '' ? null : String(v));
        const num = (v: any): number | null => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
        this.result = {
            paymentLinkId: num(parsed.paymentLinkId),
            total: Number(parsed.total ?? 0),
            customers: Number(parsed.customers ?? 0),
            page: Number(parsed.page ?? 1),
            pageSize: Number(parsed.pageSize ?? 25),
            cards: Array.isArray(parsed.cards) ? parsed.cards.map((c: any) => ({
                id: Number(c?.id),
                accountId: num(c?.accountId),
                customerName: text(c?.customerName),
                customerEmail: text(c?.customerEmail),
                customerRemoved: c?.customerRemoved === true,
                cardBrand: text(c?.cardBrand),
                lastFour: text(c?.lastFour),
                expMonth: text(c?.expMonth),
                expYear: text(c?.expYear),
                bankAccount: c?.bankAccount === true,
                savedAt: num(c?.savedAt),
                state: String(c?.state ?? ''),
                stateLabel: String(c?.stateLabel ?? ''),
                defaultCard: c?.defaultCard === true,
            })) : [],
        };
        return this;
    }

    public getClientReturnValue(): CaptureFormCards {
        return this.result;
    }
}
