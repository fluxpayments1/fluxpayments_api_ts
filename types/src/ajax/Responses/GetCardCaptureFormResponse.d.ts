import { ResponseBodyBase } from "./ResponseBodyBase";
export interface GetCardCaptureFormResult {
    merchantName: string;
    customerEmail: string;
    customerFirstName: string;
    customerLastName: string;
    /**
     * THE AUTHORIZATION TEXT. Render it verbatim beside the acceptance checkbox.
     * Server-built from the payment link + merchant, and the identical string is
     * snapshotted onto the saved card when the capture succeeds — that equality is
     * the whole evidentiary value of a card capture form, and it holds only while
     * this is what the customer was actually shown.
     */
    termsText: string;
    allowCardEntry: boolean;
    /**
     * Reflects the MERCHANT's ACH setting. An embedded card-only integration ignores
     * it — a capture form always permits ACH server-side when the merchant has ACH
     * enabled, and that is deliberate (the Flux-hosted form and the Forth intakes
     * both rely on it). Rendering card fields only is the whole of "card only".
     */
    allowACHEntry: boolean;
    allowSavedMethod: boolean;
    /** Only meaningful for the Flux-hosted form. */
    redirectUrl: string;
    /**
     * An OPEN card form (change ticket #79): no customer on the link, filled in by many people.
     * Show empty contact fields; each person types their own name, email, phone and card. False
     * on every other form (and from an older backend).
     */
    openForm: boolean;
    /**
     * The form takes no card right now: an open form locked after too many declined cards (until
     * the business unlocks it in the Flux portal) or paused for an hour. Show `lockedMessage`
     * instead of the card fields; the card check refuses on its own either way.
     */
    locked: boolean;
    lockedMessage?: string;
}
export declare class GetCardCaptureFormResponse extends ResponseBodyBase {
    private merchantName;
    private customerEmail;
    private customerFirstName;
    private customerLastName;
    private termsText;
    private allowCardEntry;
    private allowACHEntry;
    private allowSavedMethod;
    private redirectUrl;
    private openForm;
    private locked;
    private lockedMessage?;
    constructor();
    setResponseJSON(jsonString: string): GetCardCaptureFormResponse;
    getClientReturnValue(): GetCardCaptureFormResult;
}
