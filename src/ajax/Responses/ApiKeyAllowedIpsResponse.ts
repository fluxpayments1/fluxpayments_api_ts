import { ResponseBodyBase } from "./ResponseBodyBase";

/** An address an API key was used from lately (kept 7 days, newest first). */
export interface ApiKeyRecentAddress {
    ip: string;
    /** Epoch milliseconds of the latest call from this address. */
    lastSeenMs: number;
    /** True when that latest call was refused by the key's list. */
    refused: boolean;
    /** True when the key's CURRENT list lets this address in (always true with no list). */
    coveredByList: boolean;
}

/** One active API key of the business and its allowed IP list (empty = works from any address). */
export interface ApiKeyAllowedIpsRow {
    macId: number;
    /** The key's public half (pk_...), to tell keys apart. Never the secret. */
    customerPublicKey: string | null;
    allowedIps: string[];
    recent: ApiKeyRecentAddress[];
}

/**
 * getApiKeyAllowedIpsWeb / updateApiKeyAllowedIpsWeb (change ticket #247). A read answers
 * every active API key of the business; a save answers the one key it changed.
 */
export interface ApiKeyAllowedIpsResult {
    ok: boolean;
    keys: ApiKeyAllowedIpsRow[];
    /** The address this browser is calling from, as the server sees it (null when unknown). */
    yourIp: string | null;
    /** True when a save sent the list the key already had (nothing was written). */
    unchanged: boolean;
    /** A sentence for the user after a save. */
    notice: string | null;
    maxEntries: number;
    minPrefixV4: number;
    minPrefixV6: number;
}

export class ApiKeyAllowedIpsResponse extends ResponseBodyBase {
    private result: ApiKeyAllowedIpsResult = {
        ok: false, keys: [], yourIp: null, unchanged: false, notice: null, maxEntries: 20, minPrefixV4: 8, minPrefixV6: 16,
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ApiKeyAllowedIpsResponse {
        const p = JSON.parse(jsonString);
        const keys: ApiKeyAllowedIpsRow[] = Array.isArray(p.keys) ? p.keys.map((k: any) => ({
            macId: Number(k.macId),
            customerPublicKey: k.customerPublicKey ?? null,
            allowedIps: Array.isArray(k.allowedIps) ? k.allowedIps.map((s: any) => String(s)) : [],
            recent: Array.isArray(k.recent) ? k.recent.map((r: any) => ({
                ip: String(r.ip),
                lastSeenMs: Number(r.lastSeenMs) || 0,
                refused: !!r.refused,
                coveredByList: !!r.coveredByList,
            })) : [],
        })) : [];
        this.result = {
            ok: !!p.ok,
            keys,
            yourIp: p.yourIp ?? null,
            unchanged: !!p.unchanged,
            notice: p.notice ?? null,
            maxEntries: p.maxEntries != null ? Number(p.maxEntries) : 20,
            minPrefixV4: p.minPrefixV4 != null ? Number(p.minPrefixV4) : 8,
            minPrefixV6: p.minPrefixV6 != null ? Number(p.minPrefixV6) : 16,
        };
        return this;
    }

    public getClientReturnValue(): ApiKeyAllowedIpsResult {
        return this.result;
    }
}
