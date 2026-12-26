import { ResponseBodyBase } from "./ResponseBodyBase";

export interface WebAuthnCredentialInfo {
    id: number;
    label: string;
    aaguid: string;
    createdAt: number;
    lastUsedAt: number;
}

export interface WebAuthnResult {
    optionsJson?: string;
    createdCredentialId?: string;
    createdLabel?: string;
    twoFactorSecret?: string;
    credentials?: WebAuthnCredentialInfo[];
    /** This login must sign in with a passkey (change ticket fluxpayments1/flux_container#359). */
    passkeyRequired?: boolean;
    /** It has shown none in this session, so nothing else is open yet. */
    setUpNeeded?: boolean;
    /** This session came with the link for a lost passkey: a new one is set up, the old ones end. */
    replacing?: boolean;
    backupCodesLeft?: number;
    /** After a lost passkey was replaced: when transfers and new users open again (epoch ms). */
    restsUntil?: number;
    confirmed?: boolean;
    /** New backup codes. The server can never show them again. */
    backupCodes?: string[];
    status?: number;
    errorMsg?: string;
}

export class WebAuthnResponse extends ResponseBodyBase {
    private result: WebAuthnResult = {};

    constructor() {
        super();
    }

    public setResponseJSON(jsonString: string): WebAuthnResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            optionsJson: p.optionsJson,
            createdCredentialId: p.createdCredentialId,
            createdLabel: p.createdLabel,
            twoFactorSecret: p.twoFactorSecret,
            credentials: p.credentials || [],
            passkeyRequired: p.passkeyRequired === true,
            setUpNeeded: p.setUpNeeded === true,
            replacing: p.replacing === true,
            backupCodesLeft: p.backupCodesLeft ?? undefined,
            restsUntil: p.restsUntil ?? undefined,
            confirmed: p.confirmed === true,
            backupCodes: p.backupCodes || undefined,
            status: p.status,
            errorMsg: p.errorMsg,
        };
        return this;
    }

    public getClientReturnValue(): WebAuthnResult {
        return this.result;
    }
}
