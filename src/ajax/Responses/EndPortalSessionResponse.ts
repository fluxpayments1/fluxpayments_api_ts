import { ResponseBodyBase } from "./ResponseBodyBase";

/** What the portal sign-out answered: `ended` is true when the server deleted the session. */
export interface EndPortalSessionResult {
    ended: boolean;
}

export class EndPortalSessionResponse extends ResponseBodyBase {
    private result: EndPortalSessionResult = { ended: false };

    constructor() { super(); }

    public setResponseJSON(jsonString: string): EndPortalSessionResponse {
        const p = JSON.parse(jsonString);
        this.result = { ended: !!(p && p.ended) };
        return this;
    }

    public getClientReturnValue(): EndPortalSessionResult {
        return this.result;
    }
}
