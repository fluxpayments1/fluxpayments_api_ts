import { RequestBodyBase } from "./RequestBodyBase";

/**
 * The PCI DSS self-assessment questionnaire (SAQ A) gate (change ticket
 * fluxpayments1/flux_container#102). Three request bodies; endpoint strings carry no "Web"
 * (CMMT appends it in the browser).
 */

/** getSaqStatusWeb takes NO parameters: scope is the signed-in merchant, never a body value. */
export class GetSaqStatusRequest extends RequestBodyBase {
    constructor() { super(); }
    public loadClientData(): void { /* no parameters */ }
    public getRequestAsString(): string { return JSON.stringify({}); }
}

export interface SubmitSaqOpts {
    /** The hash the status call returned for the questionnaire that was rendered — the server refuses a mismatch. */
    questionnaireSha256: string;
    /** Must be true: the signer ticked the attestation. */
    attested: boolean;
    /** Eligibility item id -> confirmed. */
    eligibility: { [id: string]: boolean };
    /** Requirement item id -> answer code from the questionnaire's answerOptions. */
    answers: { [id: string]: string };
    /** Requirement item id -> explanation (required for answer codes that say so). */
    explanations?: { [id: string]: string };
    /** Merchant detail key -> value (the questionnaire's merchantFields). */
    merchantFacts: { [key: string]: string };
    signerName: string;
    signerTitle: string;
    /** Canvas PNG as a data URL (`data:image/png;base64,...`). */
    signatureDataUrl: string;
}

export class SubmitSaqRequest extends RequestBodyBase {
    private opts: SubmitSaqOpts | undefined;

    constructor() { super(); }

    public loadClientData(opts: SubmitSaqOpts) {
        this.opts = opts;
        return this;
    }

    public getRequestAsString(): string {
        const o = this.opts || ({} as SubmitSaqOpts);
        return JSON.stringify({
            questionnaireSha256: o.questionnaireSha256,
            attested: !!o.attested,
            eligibility: o.eligibility || {},
            answers: o.answers || {},
            explanations: o.explanations || {},
            merchantFacts: o.merchantFacts || {},
            signerName: o.signerName,
            signerTitle: o.signerTitle,
            signatureDataUrl: o.signatureDataUrl,
        });
    }
}

/**
 * manageSaqCompletionsWeb (Flux admins: `list` | `askAgain` | `exempt`) and downloadSaqWeb
 * (`completionId` only; a merchant may leave it out for their current completion).
 */
export interface ManageSaqCompletionsOpts {
    action?: string;
    completionId?: number;
    merchantId?: number;
    reason?: string;
}

export class ManageSaqCompletionsRequest extends RequestBodyBase {
    private opts: ManageSaqCompletionsOpts = {};

    constructor() { super(); }

    public loadClientData(opts?: ManageSaqCompletionsOpts) {
        this.opts = opts || {};
        return this;
    }

    public getRequestAsString(): string {
        const o = this.opts || {};
        const body: any = {};
        if (o.action) body.action = o.action;
        if (o.completionId !== undefined && o.completionId !== null) body.completionId = o.completionId;
        if (o.merchantId !== undefined && o.merchantId !== null) body.merchantId = o.merchantId;
        if (o.reason !== undefined && o.reason !== null) body.reason = o.reason;
        return JSON.stringify(body);
    }
}
