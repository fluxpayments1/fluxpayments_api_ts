import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of getApiKeyAllowedIpsWeb and updateApiKeyAllowedIpsWeb (change ticket #247): an API
 * key's allowed IP list. The read sends `{}` (the business is the act-as-resolved merchant);
 * the save sends the key's `macId` and its whole new list (an empty list removes the
 * restriction). The server checks and normalizes every entry.
 */
export class ApiKeyAllowedIpsRequest extends RequestBodyBase {
    private macId?: number;
    private allowedIps?: string[];

    constructor() { super(); }

    public loadClientData(macId?: number, allowedIps?: string[]) {
        this.macId = macId;
        this.allowedIps = allowedIps;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.macId !== undefined && this.macId !== null) body.macId = this.macId;
        if (Array.isArray(this.allowedIps)) body.allowedIps = this.allowedIps.map((s) => String(s));
        return JSON.stringify(body);
    }
}
