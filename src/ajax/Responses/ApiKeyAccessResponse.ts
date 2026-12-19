import { ResponseBodyBase } from "./ResponseBodyBase";

/** "OFF" | "VIEW" | "CHANGE" | "SOME" (SOME = part of an area, as an old key may hold). */
export type ApiKeyAccessLevel = "OFF" | "VIEW" | "CHANGE" | "SOME";

/** One area of what an API key can do, with the catalog ids of its two levels. */
export interface ApiKeyAccessArea {
    key: string;
    name: string;
    /** What View lets the key do (for a toggle: what On does). */
    says: string;
    /** What View and change adds; null when the area has no change level. */
    changeSays: string | null;
    /** On/off only. */
    toggle: boolean;
    /** Can make keys or send money out: shown with a warning, never in a named choice. */
    risky: boolean;
    /** Shown only when crypto is on for the business. */
    cryptoOnly: boolean;
    viewPermissions: string[];
    changePermissions: string[];
    viewIds: number[];
    changeIds: number[];
}

/** A named choice ("Take payments", "Read only", "Full access"). */
export interface ApiKeyAccessPreset {
    key: string;
    name: string;
    says: string;
    /** Area key -> VIEW or CHANGE (areas not listed are OFF). */
    levels: { [area: string]: ApiKeyAccessLevel };
    permissionIds: number[];
}

/** One active API key of the business, described. Never the secret. */
export interface ApiKeyAccessKey {
    macId: number;
    customerPublicKey: string | null;
    /** "take_payments" | "read_only" | "full_access" | "custom". */
    preset: string;
    presetName: string;
    readOnly: boolean;
    canManageKeys: boolean;
    canSendMoney: boolean;
    levels: { [area: string]: ApiKeyAccessLevel };
    /** Every permission id the key holds, sorted (rows that do nothing for a key included). */
    permissionIds: number[];
    /** How many of its rows do nothing for an API key. */
    leftover: number;
    summary: string[];
    /** The AI app this key connects ("Claude", "ChatGPT", ...), or null for an ordinary key (change ticket #278). */
    aiApp: string | null;
}

/**
 * getApiKeyAccessWeb / updateApiKeyAccessWeb (change ticket #275). A read answers every active
 * API key of the business; a save answers the one key it changed, with what it gained and lost.
 */
export interface ApiKeyAccessResult {
    ok: boolean;
    cryptoEnabled: boolean;
    /** The caller may grant anything; otherwise only `callerPermissionIds`. */
    callerIsAdmin: boolean;
    callerPermissionIds: number[];
    areas: ApiKeyAccessArea[];
    presets: ApiKeyAccessPreset[];
    keys: ApiKeyAccessKey[];
    unchanged: boolean;
    notice: string | null;
    /** After a save: the permissions ("TYPE:ACTION") the key gained and lost. */
    gained: string[];
    lost: string[];
}

const LEVELS: ApiKeyAccessLevel[] = ["OFF", "VIEW", "CHANGE", "SOME"];

function level(v: any): ApiKeyAccessLevel {
    const s = String(v ?? "OFF").toUpperCase();
    return (LEVELS as string[]).includes(s) ? (s as ApiKeyAccessLevel) : "OFF";
}

function levels(v: any): { [area: string]: ApiKeyAccessLevel } {
    const out: { [area: string]: ApiKeyAccessLevel } = {};
    if (v && typeof v === "object") for (const k of Object.keys(v)) out[k] = level(v[k]);
    return out;
}

function nums(v: any): number[] {
    return Array.isArray(v) ? v.map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n)) : [];
}

function strs(v: any): string[] {
    return Array.isArray(v) ? v.map((s: any) => String(s)) : [];
}

export class ApiKeyAccessResponse extends ResponseBodyBase {
    private result: ApiKeyAccessResult = {
        ok: false, cryptoEnabled: false, callerIsAdmin: false, callerPermissionIds: [], areas: [], presets: [], keys: [],
        unchanged: false, notice: null, gained: [], lost: [],
    };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): ApiKeyAccessResponse {
        const p = JSON.parse(jsonString);
        const areas: ApiKeyAccessArea[] = Array.isArray(p.areas) ? p.areas.map((a: any) => ({
            key: String(a.key),
            name: String(a.name ?? ""),
            says: String(a.says ?? ""),
            changeSays: a.changeSays ?? null,
            toggle: !!a.toggle,
            risky: !!a.risky,
            cryptoOnly: !!a.cryptoOnly,
            viewPermissions: strs(a.viewPermissions),
            changePermissions: strs(a.changePermissions),
            viewIds: nums(a.viewIds),
            changeIds: nums(a.changeIds),
        })) : [];
        const presets: ApiKeyAccessPreset[] = Array.isArray(p.presets) ? p.presets.map((r: any) => ({
            key: String(r.key),
            name: String(r.name ?? ""),
            says: String(r.says ?? ""),
            levels: levels(r.levels),
            permissionIds: nums(r.permissionIds),
        })) : [];
        const keys: ApiKeyAccessKey[] = Array.isArray(p.keys) ? p.keys.map((k: any) => ({
            macId: Number(k.macId),
            customerPublicKey: k.customerPublicKey ?? null,
            preset: String(k.preset ?? "custom"),
            presetName: String(k.presetName ?? "Custom"),
            readOnly: !!k.readOnly,
            canManageKeys: !!k.canManageKeys,
            canSendMoney: !!k.canSendMoney,
            levels: levels(k.levels),
            permissionIds: nums(k.permissionIds),
            leftover: Number(k.leftover) || 0,
            summary: strs(k.summary),
            aiApp: typeof k.aiApp === "string" && k.aiApp.length > 0 ? k.aiApp : null,
        })) : [];
        this.result = {
            ok: !!p.ok,
            cryptoEnabled: !!p.cryptoEnabled,
            callerIsAdmin: !!p.callerIsAdmin,
            callerPermissionIds: nums(p.callerPermissionIds),
            areas,
            presets,
            keys,
            unchanged: !!p.unchanged,
            notice: p.notice ?? null,
            gained: strs(p.gained),
            lost: strs(p.lost),
        };
        return this;
    }

    public getClientReturnValue(): ApiKeyAccessResult {
        return this.result;
    }
}
