import { ResponseBodyBase } from "./ResponseBodyBase";

/** A {kind, label} pair; the label is written by the server for this viewer. */
export interface OriginKindLabel {
    kind: string;
    label: string;
}

/** A record this one came from: `type` is the portal page it opens on (Invoice, Transaction, ...). */
export interface OriginSource {
    type: string;
    id: number;
    title: string;
}

/** getRecordOriginWeb: how one record was created. */
export interface RecordOrigin {
    objectType: string | null;
    id: number | null;
    /** Epoch millis. */
    createdAt: number | null;
    createdBy: OriginKindLabel | null;
    through: OriginKindLabel | null;
    sources: OriginSource[];
    /** Written when the record was created (not worked out afterwards). */
    recorded: boolean;
    /** Worked out from data a merchant or API caller could have written. */
    inferred: boolean;
    /** Nothing is known about who created it. */
    notRecorded: boolean;
    /** What to show when nothing is known, e.g. "Not recorded (created before Dec 16, 2026)". */
    notRecordedLabel: string | null;
}

/** Whitelist parse: a key the backend adds is dropped until it is named here. */
export class GetRecordOriginResponse extends ResponseBodyBase {
    private result: RecordOrigin = {
        objectType: null, id: null, createdAt: null, createdBy: null, through: null,
        sources: [], recorded: false, inferred: false, notRecorded: true, notRecordedLabel: null,
    };

    constructor() {
        super();
    }

    public setResponseJSON(jsonString: string): GetRecordOriginResponse {
        const p = JSON.parse(jsonString);
        const text = (v: any): string | null => (v == null || v === '' ? null : String(v));
        const num = (v: any): number | null => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
        const pair = (v: any): OriginKindLabel | null =>
            v && typeof v === 'object' && v.label != null ? { kind: String(v.kind ?? ''), label: String(v.label) } : null;
        this.result = {
            objectType: text(p.objectType),
            id: num(p.id),
            createdAt: num(p.createdAt),
            createdBy: pair(p.createdBy),
            through: pair(p.through),
            sources: Array.isArray(p.sources) ? p.sources
                .filter((s: any) => s && s.type != null && s.id != null)
                .map((s: any) => ({ type: String(s.type), id: Number(s.id), title: String(s.title ?? '') })) : [],
            recorded: p.recorded === true,
            inferred: p.inferred === true,
            notRecorded: p.notRecorded === true,
            notRecordedLabel: text(p.notRecordedLabel),
        };
        return this;
    }

    public getClientReturnValue(): RecordOrigin {
        return this.result;
    }
}
