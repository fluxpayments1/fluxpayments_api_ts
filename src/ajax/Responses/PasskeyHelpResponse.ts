import { ResponseBodyBase } from "./ResponseBodyBase";

/** A business of the login that asks. */
export interface PasskeyHelpBusiness {
    merchantId: number;
    name?: string;
    /** From the signed application: the ones an administrator calls. */
    phones?: string[];
    /** From the business's settings, when it is another one: its own users can change it. */
    settingsPhone?: string;
    contactName?: string;
}

/**
 * One "I lost my passkey" form that waits, or, with `replacedAt`, a lost passkey that was replaced
 * (change ticket fluxpayments1/flux_container#359).
 */
export interface PasskeyHelpEntry {
    id: number;
    createdAt?: number;
    replacedAt?: number;
    /** Typed into the form by whoever sent it: never proof of anything. */
    askedName?: string;
    askedPhone?: string;
    askedMessage?: string;
    askedIp?: string;
    /** They say the password is lost too (change ticket fluxpayments1/flux_container#362). */
    askedPasswordToo?: boolean;
    /** The login has no passkey yet: it needs no link, it sets one up by signing in (#378). */
    noPasskey?: boolean;
    loginEmail?: string;
    businesses?: PasskeyHelpBusiness[];
}

export class PasskeyHelpResponse extends ResponseBodyBase {
    private requests: PasskeyHelpEntry[] = [];

    public setResponseJSON(json: string): PasskeyHelpResponse {
        this.requests = JSON.parse(json)?.requests || [];
        return this;
    }

    public getClientReturnValue(): PasskeyHelpEntry[] {
        return this.requests;
    }
}
