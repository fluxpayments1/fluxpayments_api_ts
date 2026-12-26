import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * What a sign-in with an address starts from (change ticket fluxpayments1/flux_container#359). The
 * server answers the same way for every address, so nothing here says whether it has a login.
 */
export interface SignInOffer {
    publicKey: string;
    /** What a passkey has to sign. Missing on a server that doesn't take passkeys yet. */
    passkeyChallenge?: string;
    passkeyRpId?: string;
    /** Everybody signs in with a passkey: the page leads with it. */
    passkeyForEveryone?: boolean;
}

export class SignInOfferResponse extends ResponseBodyBase {
    private offer: SignInOffer;

    public setResponseJSON(json: string): SignInOfferResponse {
        const p = JSON.parse(json);
        this.offer = {
            publicKey: p.publicKey,
            passkeyChallenge: p.passkeyChallenge || undefined,
            passkeyRpId: p.passkeyRpId || undefined,
            passkeyForEveryone: p.passkeyForEveryone === true,
        };
        return this;
    }

    public getClientReturnValue(): SignInOffer {
        return this.offer;
    }
}

/** Where a sign-in stands once its password was right. */
export interface SignInResult {
    /** Complete: a passkey, a backup code or a reset link came with it, so no code was emailed. */
    signedIn: boolean;
    /** This login must set up a passkey (or use the one it has) before anything else opens. */
    passkeySetUpNeeded: boolean;
}

export class SignInResultResponse extends ResponseBodyBase {
    private result: SignInResult = { signedIn: false, passkeySetUpNeeded: false };

    public setResponseJSON(json: string): SignInResultResponse {
        const p = JSON.parse(json) || {};
        this.result = { signedIn: p.signedIn === true, passkeySetUpNeeded: p.passkeySetUpNeeded === true };
        return this;
    }

    public getClientReturnValue(): SignInResult {
        return this.result;
    }
}
