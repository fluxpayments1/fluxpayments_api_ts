import { ResponseBodyBase } from "./ResponseBodyBase";

/** One business that reads the same CyberSource key file (they share a CyberSource account id). */
export interface CyberSourceKeyBusiness {
    merchantId: number | null;
    businessName: string | null;
    /** True = a live business. */
    prodEnv: boolean | null;
}

/**
 * updateMerchantCyberSourceKeyWeb (change ticket #266): the review of a key file, or the result
 * of installing it. A refusal never arrives here: it is a non-200 whose body is the sentence to
 * show. Nothing in this reply is secret (no password, no key).
 */
export interface UpdateMerchantCyberSourceKeyResult {
    /** True only when the new file and at least one business's password were saved. */
    installed: boolean;
    /**
     * 'KEY_UNVERIFIED' on a 200 = nothing was installed: CyberSource could not be reached to
     * check the key. Re-send the install with `acceptUnverifiedKey` to go ahead anyway.
     */
    confirmRequired: 'KEY_UNVERIFIED' | null;
    confirmMessage: string | null;
    /** Installed, but something still needs doing (a business left behind, a cache not replaced). */
    warning: string | null;

    merchantId: number | null;
    businessName: string | null;
    /** The business's CyberSource account id. This call never changes it. */
    csMerchantId: string | null;
    prodEnv: boolean | null;

    newCertSubject: string | null;
    newCertSerial: string | null;
    newCertSha256: string | null;
    /** Epoch milliseconds. */
    newNotBefore: number | null;
    newNotAfter: number | null;
    newDaysLeft: number | null;
    newExpiresSoon: boolean;

    /** The key in place before this call: OK, EXPIRED, NONE, UNREADABLE ... */
    currentState: string | null;
    currentCertSha256: string | null;
    currentNotAfter: number | null;
    /** The uploaded file is the key already in use. */
    sameKey: boolean;

    /** What CyberSource said when asked with the new key. */
    cyberSourceAnswer: 'ACCEPTED' | 'REFUSED' | 'UNKNOWN' | null;
    cyberSourceHttpStatus: number | null;
    cyberSourceDetail: string | null;

    /** Every business that reads this key file; an install updates all of them. */
    businesses: CyberSourceKeyBusiness[];
    /** Merchant ids whose password could NOT be saved by an install. */
    notUpdated: number[];
}

const str = (v: any): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const num = (v: any): number | null => (v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
const bool = (v: any): boolean | null => (typeof v === 'boolean' ? v : null);

export class UpdateMerchantCyberSourceKeyResponse extends ResponseBodyBase {
    private result: UpdateMerchantCyberSourceKeyResult = UpdateMerchantCyberSourceKeyResponse.read({});

    constructor() { super(); }

    /** Off, empty or null unless the server says otherwise: nothing here is ever assumed. */
    public static read(p: any): UpdateMerchantCyberSourceKeyResult {
        p = p || {};
        const answer = p.cyberSourceAnswer;
        return {
            installed: p.installed === true,
            confirmRequired: p.confirmRequired === 'KEY_UNVERIFIED' ? 'KEY_UNVERIFIED' : null,
            confirmMessage: str(p.confirmMessage),
            warning: str(p.warning),
            merchantId: num(p.merchantId),
            businessName: str(p.businessName),
            csMerchantId: str(p.csMerchantId),
            prodEnv: bool(p.prodEnv),
            newCertSubject: str(p.newCertSubject),
            newCertSerial: str(p.newCertSerial),
            newCertSha256: str(p.newCertSha256),
            newNotBefore: num(p.newNotBefore),
            newNotAfter: num(p.newNotAfter),
            newDaysLeft: num(p.newDaysLeft),
            newExpiresSoon: p.newExpiresSoon === true,
            currentState: str(p.currentState),
            currentCertSha256: str(p.currentCertSha256),
            currentNotAfter: num(p.currentNotAfter),
            sameKey: p.sameKey === true,
            cyberSourceAnswer: answer === 'ACCEPTED' || answer === 'REFUSED' || answer === 'UNKNOWN' ? answer : null,
            cyberSourceHttpStatus: num(p.cyberSourceHttpStatus),
            cyberSourceDetail: str(p.cyberSourceDetail),
            businesses: Array.isArray(p.businesses)
                ? p.businesses.map((b: any) => ({
                    merchantId: num(b?.merchantId),
                    businessName: str(b?.businessName),
                    prodEnv: bool(b?.prodEnv),
                }))
                : [],
            notUpdated: Array.isArray(p.notUpdated)
                ? p.notUpdated.map((n: any) => Number(n)).filter((n: number) => !isNaN(n))
                : [],
        };
    }

    public setResponseJSON(jsonString: string): UpdateMerchantCyberSourceKeyResponse {
        this.result = UpdateMerchantCyberSourceKeyResponse.read(JSON.parse(jsonString));
        return this;
    }

    public getClientReturnValue(): UpdateMerchantCyberSourceKeyResult {
        return this.result;
    }
}
