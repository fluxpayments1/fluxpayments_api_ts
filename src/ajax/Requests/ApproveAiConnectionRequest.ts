import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of approveAiConnectionWeb (change ticket #278): `request` is the Connect page's `req`
 * (made by GET /oauth/authorize on ai.fluxpayments.com). Send `look: true` to have the server
 * describe it (the app's name and where the code goes) without doing anything, or `allow`
 * true (Allow) / false (Cancel).
 */
export class ApproveAiConnectionRequest extends RequestBodyBase {
    private request?: string;
    private allow?: boolean;
    private look?: boolean;

    constructor() { super(); }

    public loadClientData(request?: string, allow?: boolean | null, look?: boolean | null) {
        this.request = request;
        this.allow = allow ?? undefined;
        this.look = look ?? undefined;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = { request: String(this.request ?? "") };
        if (this.look === true) body.look = true;
        else body.allow = this.allow === true;
        return JSON.stringify(body);
    }
}
