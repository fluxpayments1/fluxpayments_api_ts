import { ResponseBodyBase } from "./ResponseBodyBase";

export interface CreateMerchantAccountResult {
    merchantId: number | null;
    macId: number | null;
    email: string | null;
    businessName: string | null;
    /** Whether the welcome email was actually sent. The merchant exists either way. */
    inviteEmailSent: boolean;
    /**
     * True when the owner's email already had a Flux login: they were emailed an "added to this
     * business" note and sign in with their existing password, so there is no set-password link
     * (change ticket #76 - the done screen said there was).
     */
    attachedExistingLogin: boolean;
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
    /** Whether the fee table sent was saved (change ticket #198). False = the merchant was created
     *  but its fees were not stored: it will see VyaPay's default table until set again.
     *  Undefined when no table was sent, or from an older backend. */
    feeScheduleSaved?: boolean;
}

export class CreateMerchantAccountResponse extends ResponseBodyBase {
    private result: CreateMerchantAccountResult = {
        merchantId: null, macId: null, email: null, businessName: null,
        inviteEmailSent: false, attachedExistingLogin: false, confirmRequired: null, confirmMessage: null, sandbox: false,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): CreateMerchantAccountResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            merchantId: p.merchantId ?? null,
            macId: p.macId ?? null,
            email: p.email ?? null,
            businessName: p.businessName ?? null,
            inviteEmailSent: !!p.inviteEmailSent,
            attachedExistingLogin: !!p.attachedExistingLogin,
            confirmRequired: p.confirmRequired ?? null,
            confirmMessage: p.confirmMessage ?? null,
            sandbox: !!p.sandbox,
            autoSaveCards: typeof p.autoSaveCards === 'boolean' ? p.autoSaveCards : undefined,
            feeScheduleSaved: typeof p.feeScheduleSaved === 'boolean' ? p.feeScheduleSaved : undefined,
        };
        return this;
    }

    public getClientReturnValue(): CreateMerchantAccountResult {
        return this.result;
    }
}
