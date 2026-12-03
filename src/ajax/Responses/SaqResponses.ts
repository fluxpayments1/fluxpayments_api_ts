import { ResponseBodyBase } from "./ResponseBodyBase";

/** The SAQ gate (change ticket fluxpayments1/flux_container#102). */
export interface SaqStatusResult {
    /** True = the portal must show the questionnaire and block until it is completed. */
    required: boolean;
    /**
     * Why it is not required (null when it is): portal | exempt | off | sandbox | agreement_first |
     * unavailable | partner_act_as | admin | multi_merchant | not_merchant_admin.
     */
    source: string | null;
    saqType: string | null;
    version: string | null;
    /** Present only when required: echoed back on submit. */
    questionnaireSha256: string | null;
    /** Present only when required: the questionnaire file's text (JSON). */
    questionnaireJson: string | null;
    /** Present only when required: merchant details prefilled from the merchant record. */
    prefill: { [key: string]: string } | null;
    /** True when an earlier completion has expired (the yearly renewal). */
    renewal: boolean;
    previousCompletedAt: string | number | null;
    completionId: number | null;
    completedAt: string | number | null;
    expiresAt: string | number | null;
    canDownload: boolean;
}

/** Shared by getSaqStatus and submitSaq — the server answers both with the same shape. */
export class SaqStatusResponse extends ResponseBodyBase {
    private result: SaqStatusResult = {
        required: false, source: null, saqType: null, version: null, questionnaireSha256: null,
        questionnaireJson: null, prefill: null, renewal: false, previousCompletedAt: null,
        completionId: null, completedAt: null, expiresAt: null, canDownload: false,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SaqStatusResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            required: !!p.required,
            source: p.source ?? null,
            saqType: p.saqType ?? null,
            version: p.version ?? null,
            questionnaireSha256: p.questionnaireSha256 ?? null,
            questionnaireJson: p.questionnaireJson ?? null,
            prefill: p.prefill ?? null,
            renewal: !!p.renewal,
            previousCompletedAt: p.previousCompletedAt ?? null,
            completionId: p.completionId ?? null,
            completedAt: p.completedAt ?? null,
            expiresAt: p.expiresAt ?? null,
            canDownload: !!p.canDownload,
        };
        return this;
    }

    public getClientReturnValue(): SaqStatusResult { return this.result; }
}

export interface SaqCompletionRow {
    id: number;
    merchantId: number;
    /** portal | exempt */
    source: string | null;
    saqType: string | null;
    questionnaireVersion: string | null;
    signerName: string | null;
    signerTitle: string | null;
    completedAt: string | number | null;
    expiresAt: string | number | null;
    voidedAt: string | number | null;
    voidReason: string | null;
    exemptReason: string | null;
    ip: string | null;
    hasPdf: boolean;
    /** This row is what stops the gate for its merchant. */
    current: boolean;
}

export interface SaqCompletionsResult {
    rows: SaqCompletionRow[];
    /** False while no questionnaire file is installed: the gate is off and nobody is asked. */
    questionnaireAvailable: boolean;
    questionnaireVersion: string | null;
    message: string | null;
    /** downloadSaq only: a signed, short-lived link to the PDF. */
    url: string | null;
    fileName: string | null;
}

/** Shared by manageSaqCompletions and downloadSaq. */
export class SaqCompletionsResponse extends ResponseBodyBase {
    private result: SaqCompletionsResult = {
        rows: [], questionnaireAvailable: false, questionnaireVersion: null, message: null, url: null, fileName: null,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): SaqCompletionsResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            rows: Array.isArray(p.rows) ? p.rows : [],
            questionnaireAvailable: !!p.questionnaireAvailable,
            questionnaireVersion: p.questionnaireVersion ?? null,
            message: p.message ?? null,
            url: p.url ?? null,
            fileName: p.fileName ?? null,
        };
        return this;
    }

    public getClientReturnValue(): SaqCompletionsResult { return this.result; }
}
