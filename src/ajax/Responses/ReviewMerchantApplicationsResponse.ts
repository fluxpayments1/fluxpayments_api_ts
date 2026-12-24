import { ResponseBodyBase } from "./ResponseBodyBase";

/** One row of the review queue — enough to triage, and nothing more. */
export interface MerchantApplicationSummary {
    applicationId: number;
    status: string;
    organizationName: string | null;
    dbaName: string | null;
    contactEmail: string | null;
    businessState: string | null;
    monthlyMaximum: number | null;
    /** LINKED | SKIPPED | NOT_STARTED */
    bankStatus: string | null;
    signed: boolean;
    submittedAt: string | null;
    reviewedAt: string | null;
    reviewedBy: string | null;
    documentsReceived: number;
    documentsRequired: number;
    owners: number;
}

/**
 * The full application on a "get" or a "decide".
 *
 * <p>Deliberately loose. The server builds this map field by field precisely so
 * that nothing is serialized by reflection — the row carries an encrypted SSN,
 * and an encrypted bank account number, neither of which is
 * in here. Restating all forty-odd fields as a strict interface would only
 * drift from the server; the portal reads the keys it needs and the server
 * comment is the contract.
 */
export type MerchantApplicationDetail = { [key: string]: any };

export interface ReviewMerchantApplicationsResult {
    applications: MerchantApplicationSummary[];
    application: MerchantApplicationDetail;
    /** The underwriting packet, base64 PDF. Only on a "packet" action. */
    packetBase64: string | null;
    /** Set when an application was deleted, so the page can drop the row. */
    deletedApplicationId: number | null;
    packetFileName: string | null;
    packetDocumentsEmbedded: number | null;
    /** Files on the application that could NOT be placed inside the PDF. */
    packetDocumentsNotEmbedded: number | null;
    /**
     * Which acknowledgement an "approve" is waiting on, as a STABLE CODE —
     * never a message to match. Null when the approve needed no confirmation.
     *
     * Every `errorMsg` is rewritten by the server's error translator before it
     * reaches here, so branching on wording silently stops working the first
     * time the model rewords it. The status is 200 because on a non-2xx the
     * transport throws the raw body instead of decoding it; nothing was
     * created either way.
     */
    confirmRequired: 'ROUNDING' | 'P12_UNVERIFIED' | null;
    /** The question to show, verbatim. */
    confirmMessage: string | null;
    /** On "invite" / "resend": whether the link email went out. Undefined from an older backend. */
    inviteEmailSent?: boolean;
    /** On "ssncode" / "ssnshow" (change ticket #311). Undefined from an older backend. */
    ssnReveal?: SsnReveal;
    /** On "bankactivity" (change ticket #337). Undefined from an older backend. */
    bankActivity?: BankActivity;
}

/** Money in and out of the bank account a business linked, read at Mastercard when asked. */
export interface BankActivity {
    /** Newest first; `month` is "2026-12". Pending entries are not in the sums. */
    months: { month: string; moneyIn: number; moneyOut: number; count: number }[];
    /** The newest entries. A negative amount is money out. */
    latest: { date: string; description: string; amount: number; pending: boolean }[];
    total: number;
    /** Entries that read like a returned payment or an overdraft. */
    returnedItems: number;
    /** There were more entries than Flux reads, so the sums are too low. */
    incomplete: boolean;
}

/** One step of reading an owner's full Social Security number. Branch on `outcome`, never on `message`. */
export interface SsnReveal {
    outcome: 'CODE_SENT' | 'SHOWN' | 'REASON_NEEDED' | 'NO_SSN' | 'TOO_MANY_CODES' | 'EMAIL_FAILED'
        | 'WRONG_CODE' | 'CODE_ENDED' | 'UNAVAILABLE';
    message: string;
    /** On CODE_SENT and WRONG_CODE: send it back with the code. */
    revealId?: number;
    triesLeft?: number;
    /** Nine digits, on SHOWN only. Never store it. */
    ssn?: string;
    /** How long to keep it on screen. */
    showSeconds?: number;
}

export class ReviewMerchantApplicationsResponse extends ResponseBodyBase {
    private result: ReviewMerchantApplicationsResult = {
        applications: [],
        application: {},
        packetBase64: null,
        deletedApplicationId: null,
        packetFileName: null,
        packetDocumentsEmbedded: null,
        packetDocumentsNotEmbedded: null,
        confirmRequired: null,
        confirmMessage: null,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ReviewMerchantApplicationsResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            applications: (p.applications || []).map((r: any) => ({
                applicationId: r.applicationId,
                status: r.status,
                organizationName: r.organizationName ?? null,
                dbaName: r.dbaName ?? null,
                contactEmail: r.contactEmail ?? null,
                businessState: r.businessState ?? null,
                monthlyMaximum: r.monthlyMaximum ?? null,
                bankStatus: r.bankStatus ?? null,
                signed: !!r.signed,
                submittedAt: r.submittedAt ?? null,
                reviewedAt: r.reviewedAt ?? null,
                reviewedBy: r.reviewedBy ?? null,
                documentsReceived: r.documentsReceived ?? 0,
                documentsRequired: r.documentsRequired ?? 0,
                owners: r.owners ?? 0,
            })),
            application: p.application || {},
            packetBase64: p.packetBase64 ?? null,
            deletedApplicationId: p.deletedApplicationId ?? null,
            packetFileName: p.packetFileName ?? null,
            packetDocumentsEmbedded: p.packetDocumentsEmbedded ?? null,
            packetDocumentsNotEmbedded: p.packetDocumentsNotEmbedded ?? null,
            confirmRequired: p.confirmRequired ?? null,
            confirmMessage: p.confirmMessage ?? null,
            inviteEmailSent: p.inviteEmailSent,
            ssnReveal: p.ssnReveal ?? undefined,
            bankActivity: p.bankActivity ?? undefined,
        };
        return this;
    }

    public getClientReturnValue(): ReviewMerchantApplicationsResult {
        return this.result;
    }
}
