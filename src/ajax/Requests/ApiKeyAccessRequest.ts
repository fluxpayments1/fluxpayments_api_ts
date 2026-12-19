import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of getApiKeyAccessWeb and updateApiKeyAccessWeb (change ticket #275): what an API key may
 * do. The read sends `{}` (the business is the act-as-resolved merchant); the save sends the
 * key's `macId` and EITHER a named choice (`preset`: "take_payments" | "read_only" |
 * "full_access") OR the key's whole new set of permission ids (`permissionIds`), never both.
 */
export class ApiKeyAccessRequest extends RequestBodyBase {
    private macId?: number;
    private preset?: string;
    private permissionIds?: number[];

    constructor() { super(); }

    public loadClientData(macId?: number, preset?: string | null, permissionIds?: number[] | null) {
        this.macId = macId;
        this.preset = preset ?? undefined;
        this.permissionIds = permissionIds ?? undefined;
        return this;
    }

    public getRequestAsString(): string {
        const body: any = {};
        if (this.macId !== undefined && this.macId !== null) body.macId = this.macId;
        if (typeof this.preset === "string" && this.preset.length > 0) body.preset = this.preset;
        else if (Array.isArray(this.permissionIds)) body.permissionIds = this.permissionIds.map((n) => Number(n));
        return JSON.stringify(body);
    }
}
