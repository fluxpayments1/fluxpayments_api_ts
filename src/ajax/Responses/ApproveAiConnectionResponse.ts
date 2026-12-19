import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * approveAiConnectionWeb (change ticket #278). After Allow or Cancel, `redirectUrl` is where the
 * portal sends the browser next (the AI app's own callback). Never a key or a secret.
 */
export interface ApproveAiConnectionResult {
    ok: boolean;
    /** "Claude", "ChatGPT", "Gemini", or "<name> (on your computer)". */
    appName: string | null;
    /** Where the code goes: claude.ai, chatgpt.com, localhost, ... */
    appHost: string | null;
    redirectUrl: string | null;
    /** The API key made for the connection (after Allow). */
    keyId: number | null;
}

export class ApproveAiConnectionResponse extends ResponseBodyBase {
    private result: ApproveAiConnectionResult = { ok: false, appName: null, appHost: null, redirectUrl: null, keyId: null };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ApproveAiConnectionResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            ok: !!p.ok,
            appName: typeof p.appName === "string" ? p.appName : null,
            appHost: typeof p.appHost === "string" ? p.appHost : null,
            redirectUrl: typeof p.redirectUrl === "string" ? p.redirectUrl : null,
            keyId: p.keyId != null ? Number(p.keyId) : null,
        };
        return this;
    }

    public getClientReturnValue(): ApproveAiConnectionResult {
        return this.result;
    }
}
