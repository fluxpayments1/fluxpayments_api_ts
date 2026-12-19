import { RequestBodyBase } from "./RequestBodyBase";

/**
 * What the owner-only "Replace a CyberSource key" panel sends (change ticket #266).
 *
 * <p>The TARGET is the act-as-resolved merchant of the request, as with the other admin
 * switches; `merchantId` is only a cross-check and the server refuses a mismatch. The
 * CyberSource account id is never sent: the server uses the one the business already has, and
 * refuses a key file that is not for it.
 */
export interface UpdateMerchantCyberSourceKeyOpts {
    /** "check" reads the file and asks CyberSource, and writes nothing. "install" does it. */
    action: 'check' | 'install';
    merchantId: number;
    /** The .p12 file, base64 (a `data:` URL prefix is tolerated). */
    p12Base64: string;
    /** The file's password, exactly as typed. */
    p12Password: string;
    /** Second install call, after the server said it could not reach CyberSource to check the key. */
    acceptUnverifiedKey?: boolean;
}

/** updateMerchantCyberSourceKey -> updateMerchantCyberSourceKeyWeb. */
export class UpdateMerchantCyberSourceKeyRequest extends RequestBodyBase {
    private opts: UpdateMerchantCyberSourceKeyOpts;

    constructor() { super(); }

    public loadClientData(opts: UpdateMerchantCyberSourceKeyOpts) {
        this.opts = opts;
        return this;
    }

    public getRequestAsString(): string {
        const o = this.opts || ({} as UpdateMerchantCyberSourceKeyOpts);
        const body: any = {
            action: o.action,
            merchantId: o.merchantId,
            p12Base64: o.p12Base64,
            p12Password: o.p12Password,
        };
        if (o.acceptUnverifiedKey === true) body.acceptUnverifiedKey = true;
        return JSON.stringify(body);
    }
}
