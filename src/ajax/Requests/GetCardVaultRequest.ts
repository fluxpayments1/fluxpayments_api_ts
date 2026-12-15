import { RequestBodyBase } from "./RequestBodyBase";

/** Options of getCardVault (change ticket fluxpayments1/flux_container#225). */
export interface CardVaultOptions {
    /** "list" (default) or "get". */
    action?: "list" | "get";
    /** The saved card's id, for "get". */
    id?: number;
    /** From 1. */
    page?: number;
    /** Default 25, at most 100 (server). */
    pageSize?: number;
    /** Every word must match part of the customer's name or email, the last four, or the brand. */
    search?: string;
    /** Include removed cards. */
    includeRemoved?: boolean;
}

/**
 * Body for getCardVaultWeb: {"action":"list","page":1,"pageSize":25,"search":"","includeRemoved":false}
 * or {"action":"get","id":123}. Values arrive through `loadClientData` (CMMT.fetch builds the
 * request with no constructor arguments).
 */
export class GetCardVaultRequest extends RequestBodyBase {
    private opts: CardVaultOptions = {};

    constructor() {
        super();
    }

    public loadClientData(opts?: CardVaultOptions): void {
        this.opts = opts || {};
    }

    public getRequestAsString(): string {
        const o = this.opts;
        return JSON.stringify({
            action: o.action ?? "list",
            id: o.id,
            page: o.page,
            pageSize: o.pageSize,
            search: o.search,
            includeRemoved: o.includeRemoved === true,
        });
    }
}
