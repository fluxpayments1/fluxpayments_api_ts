import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body for tablePinsWeb (change ticket fluxpayments1/flux_container#138):
 * {"action": "list" | "pin" | "unpin", "listKey": "...", "objectId": 123}.
 *
 * `listKey` names the list (the portal builds it from the page, the object type and the
 * metadata page); `objectId` is the record, for pin and unpin only. The values arrive
 * through `loadClientData` (CMMT.fetch builds the request with no constructor arguments).
 */
export class TablePinsRequest extends RequestBodyBase {
    private action?: string;
    private listKey?: string;
    private objectId?: number;

    constructor() {
        super();
    }

    public loadClientData(action?: string, listKey?: string, objectId?: number): void {
        this.action = action;
        this.listKey = listKey;
        this.objectId = objectId;
    }

    public getRequestAsString(): string {
        const body: any = { action: this.action, listKey: this.listKey };
        if (this.objectId !== undefined && this.objectId !== null) body.objectId = this.objectId;
        return JSON.stringify(body);
    }
}
