import { ResponseBodyBase } from "./ResponseBodyBase";

/**
 * tablePinsWeb: one list's pinned record ids after the action, newest record first.
 * `ok` false with a `reason` (LIST_FULL, PERSON_FULL) and a `message` to show as written.
 */
export interface TablePins {
    ok: boolean;
    reason: string | null;
    message: string | null;
    listKey: string | null;
    objectIds: number[];
    /** How many rows one list may hold. */
    limit: number;
}

export class TablePinsResponse extends ResponseBodyBase {
    private result: TablePins = { ok: false, reason: null, message: null, listKey: null, objectIds: [], limit: 0 };

    constructor() {
        super();
    }

    /** Explicit whitelist: a key the backend adds is dropped until it is named here. */
    public setResponseJSON(jsonString: string): TablePinsResponse {
        const parsed = JSON.parse(jsonString);
        const text = (v: any): string | null => (v == null || v === '' ? null : String(v));
        this.result = {
            ok: parsed.ok === true,
            reason: text(parsed.reason),
            message: text(parsed.message),
            listKey: text(parsed.listKey),
            objectIds: Array.isArray(parsed.objectIds)
                ? parsed.objectIds.map((v: any) => Number(v)).filter((v: number) => Number.isFinite(v) && v > 0)
                : [],
            limit: Number(parsed.limit ?? 0),
        };
        return this;
    }

    public getClientReturnValue(): TablePins {
        return this.result;
    }
}
