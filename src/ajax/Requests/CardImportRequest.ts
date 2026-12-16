import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Options of cardImport (portal), change ticket fluxpayments1/flux_container#243:
 * "create" {name, source: "STRIPE"}, "list", "get" {importId},
 * "items" {importId, result?, offset?, limit?}, "cancel" {importId},
 * "linkKey" {importId, secretName} (Flux admins only).
 * (The payment page posts to cardImportUploadWeb itself, like its card forms.)
 */
export interface CardImportOptions {
    action: string;
    importId?: number;
    name?: string;
    source?: string;
    secretName?: string;
    result?: string;
    offset?: number;
    limit?: number;
}

/** Body for cardImportWeb. Values arrive through `loadClientData`. */
export class CardImportRequest extends RequestBodyBase {
    private opts: CardImportOptions = { action: "list" };

    constructor() {
        super();
    }

    public loadClientData(opts?: CardImportOptions): void {
        this.opts = opts || { action: "list" };
    }

    public getRequestAsString(): string {
        const o = this.opts;
        const body: any = { action: o.action };
        for (const k of ["importId", "name", "source", "secretName", "result", "offset", "limit"]) {
            const v = (o as any)[k];
            if (v !== undefined && v !== null) body[k] = v;
        }
        return JSON.stringify(body);
    }
}
