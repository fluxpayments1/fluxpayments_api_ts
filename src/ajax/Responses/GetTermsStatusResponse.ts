import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * One business's VyaPay fee table (change ticket #198): VyaPay's own three headings
 * ("Transaction Fees", "Dispute Resolution", "Other Fees"), in that order, each at most once; a
 * row is a label and an amount as free text ("Interchange + 1.00% + $0.30"). Text shown to the
 * merchant beside the agree box and in section 12 of VyaPay's terms; nothing charges from it.
 */
export interface FeeScheduleTable {
    groups: { heading: string; rows: { label: string; amount: string }[] }[];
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

    // ── VyaPay's terms, shown with Flux's (change ticket #198). Present only when required.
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
export class GetTermsStatusResponse extends ResponseBodyBase {
    private result: TermsStatusResult = {
        required: false, version: null, agreementSha256: null, agreementMarkdown: null,
        acceptedAt: null, acceptedBy: null, source: null,
        vyapayTermsVersion: null, vyapayTermsSha256: null, vyapayTermsMarkdown: null,
        vyapayFixedFees: [], fees: null, feesSha256: null,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): GetTermsStatusResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            required: !!p.required,
            version: p.version ?? null,
            agreementSha256: p.agreementSha256 ?? null,
            agreementMarkdown: p.agreementMarkdown ?? null,
            acceptedAt: p.acceptedAt ?? null,
            acceptedBy: p.acceptedBy ?? null,
            source: p.source ?? null,
            vyapayTermsVersion: p.vyapayTermsVersion ?? null,
            vyapayTermsSha256: p.vyapayTermsSha256 ?? null,
            vyapayTermsMarkdown: p.vyapayTermsMarkdown ?? null,
            vyapayFixedFees: Array.isArray(p.vyapayFixedFees) ? p.vyapayFixedFees : [],
            fees: p.fees && Array.isArray(p.fees.groups) ? p.fees : null,
            feesSha256: p.feesSha256 ?? null,
        };
        return this;
    }

    public getClientReturnValue(): TermsStatusResult { return this.result; }
}
