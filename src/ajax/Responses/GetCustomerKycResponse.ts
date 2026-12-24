import { ResponseBodyBase } from "./ResponseBodyBase";

/** One row of "what each check found": Plaid's one-word result with plain labels decided by the server. */
export interface CustomerKycCheck {
    /** e.g. `steps.verify_sms`, `kycCheck.name`, `plaidStatus`. */
    key: string;
    /** e.g. "Phone code", "Name", "Overall result". */
    label: string;
    /** Plaid's word, e.g. `success`, `match`, `no_data`. */
    result: string;
    /** e.g. "Passed", "Matches", "No record found". */
    resultLabel: string;
}

/** The ID address as Plaid read it (any part may be null). */
export interface CustomerKycAddress {
    street?: string | null;
    street2?: string | null;
    city?: string | null;
    /** A US state code for a US address. */
    region?: string | null;
    postalCode?: string | null;
    /** Two-letter ISO country. */
    country?: string | null;
}

/**
 * A customer's ID check for the KYC card (getCustomerKycWeb, Flux Guard KYC, change ticket #309).
 * Personal data: show it, never store or log it.
 */
export interface CustomerKyc {
    customerId: number;
    /** False: grey the card out and show `kycOffMessage`. The record is still shown. */
    kycEnabled: boolean;
    /** "Ask Flux to enable KYC on your account." when KYC is off; absent otherwise. */
    kycOffMessage?: string;
    status: "identified" | "failed" | "in_progress" | "expired" | "none";
    identified: boolean;
    /** Plaid said "needs review"; Flux treats it as failed. */
    needsReview: boolean;
    /** Epoch milliseconds, or null. */
    identifiedAt: number | null;
    name: string | null;
    /** yyyy-MM-dd, or null. */
    birthDate: string | null;
    /** Whole years today in New York, or null. */
    age: number | null;
    address: CustomerKycAddress | null;
    checks: CustomerKycCheck[];
    /** Plaid's reference for the session (idv_...), or null. */
    plaidReference: string | null;
    tries: number;
    /** Epoch milliseconds of the newest try, or null. */
    lastTryAt: number | null;
    /** True when the record exists but its details could not be opened; only the status is shown. */
    detailsUnavailable?: boolean;
}

export interface GetCustomerKycResult {
    ok: boolean;
    /** no_permission | bad_request | not_found | unavailable when ok is false. */
    reason: string | null;
    /** The sentence to show as written when ok is false. */
    message: string | null;
    data: CustomerKyc | null;
}

/** Answer of getCustomerKycWeb. A refusal is HTTP 200 with ok false. */
export class GetCustomerKycResponse extends ResponseBodyBase {
    private result: GetCustomerKycResult = { ok: false, reason: null, message: null, data: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): GetCustomerKycResponse {
        const p = JSON.parse(jsonString);
        const d = p.data && typeof p.data === "object" ? p.data : null;
        this.result = {
            ok: p.ok === true,
            reason: p.reason != null ? String(p.reason) : null,
            message: p.message != null ? String(p.message) : null,
            data: d ? {
                customerId: Number(d.customerId),
                kycEnabled: d.kycEnabled === true,
                kycOffMessage: d.kycOffMessage != null ? String(d.kycOffMessage) : undefined,
                status: d.status,
                identified: d.identified === true,
                needsReview: d.needsReview === true,
                identifiedAt: d.identifiedAt != null ? Number(d.identifiedAt) : null,
                name: d.name != null ? String(d.name) : null,
                birthDate: d.birthDate != null ? String(d.birthDate) : null,
                age: d.age != null ? Number(d.age) : null,
                address: d.address && typeof d.address === "object" ? d.address : null,
                checks: Array.isArray(d.checks) ? d.checks : [],
                plaidReference: d.plaidReference != null ? String(d.plaidReference) : null,
                tries: d.tries != null ? Number(d.tries) : 0,
                lastTryAt: d.lastTryAt != null ? Number(d.lastTryAt) : null,
                detailsUnavailable: d.detailsUnavailable === true ? true : undefined,
            } : null,
        };
        return this;
    }

    public getClientReturnValue(): GetCustomerKycResult {
        return this.result;
    }
}
