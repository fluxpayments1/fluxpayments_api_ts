import { ResponseBodyBase } from "./ResponseBodyBase";
/**
 * One business's VyaPay fee table (change ticket #198): VyaPay's own three headings
 * ("Transaction Fees", "Dispute Resolution", "Other Fees"), in that order, each at most once; a
 * row is a label and an amount as free text ("Interchange + 1.00% + $0.30"). Text shown to the
 * merchant beside the agree box and in section 12 of VyaPay's terms; nothing charges from it.
 */
export interface FeeScheduleTable {
    groups: {
        heading: string;
        rows: {
            label: string;
            amount: string;
        }[];
    }[];
}
export interface TermsStatusResult {
    /** True = the portal must show the agreement and block until it is accepted. */
    required: boolean;
    version: string | null;
    /** Present only when required: the hash of the markdown below, echoed back on accept. */
    agreementSha256: string | null;
    /** Present only when required. */
    agreementMarkdown: string | null;
    acceptedAt: string | number | null;
    acceptedBy: string | null;
    /** portal | onboarding | partner_act_as | unavailable | null */
    source: string | null;
    vyapayTermsVersion: string | null;
    /** Hash of vyapayTermsMarkdown, echoed back on accept. */
    vyapayTermsSha256: string | null;
    /** VyaPay's terms word for word; the line "[[FEE_TABLE]]" is where `fees` is shown. */
    vyapayTermsMarkdown: string | null;
    /** The fees VyaPay states in its own sentence in section 12, verbatim. Not editable. */
    vyapayFixedFees: string[];
    /** This business's fee table. */
    fees: FeeScheduleTable | null;
    /** Hash of `fees`, echoed back on accept: a mismatch means the fees changed after the page loaded. */
    feesSha256: string | null;
}
/** Shared by getTermsStatus and acceptTerms — the server answers both with the same shape. */
export declare class GetTermsStatusResponse extends ResponseBodyBase {
    private result;
    constructor();
    setResponseJSON(jsonString: string): GetTermsStatusResponse;
    getClientReturnValue(): TermsStatusResult;
}
