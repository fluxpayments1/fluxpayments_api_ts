import { ResponseBodyBase } from "./ResponseBodyBase";
export interface CreateMerchantAccountResult {
    merchantId: number | null;
    macId: number | null;
    email: string | null;
    businessName: string | null;
    /** Whether the set-your-password invite was actually sent. The merchant exists either way. */
    inviteEmailSent: boolean;
    /**
     * Which acknowledgement the create is waiting on, as a STABLE CODE, or
     * null when nothing needs confirming. Arrives on a 200 because a non-2xx
     * makes the transport throw the raw body; nothing was created either way.
     */
    confirmRequired: 'ROUNDING' | 'P12_UNVERIFIED' | null;
    /** The question to show, verbatim. */
    confirmMessage: string | null;
    /** True when the merchant was made on the sandbox (test) CyberSource account. */
    sandbox: boolean;
    /** Whether the new merchant saves cards automatically, read off the row the server wrote.
     *  Undefined from a backend older than this field (never coerced to false). */
    autoSaveCards?: boolean;
}
export declare class CreateMerchantAccountResponse extends ResponseBodyBase {
    private result;
    constructor();
    setResponseJSON(jsonString: string): CreateMerchantAccountResponse;
    getClientReturnValue(): CreateMerchantAccountResult;
}
