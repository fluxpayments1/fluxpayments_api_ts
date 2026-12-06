import { RequestBodyBase } from "./RequestBodyBase";

/**
 * Body of the portal sign-out (endPortalSession -> endPortalSessionWeb, 2026-12-06, change
 * ticket #127): always `{}`. The server ends the session the request presents (the httpOnly
 * cookie), never anything named in the body.
 */
export class EndPortalSessionRequest extends RequestBodyBase {

    constructor() { super(); }

    public loadClientData() {
        return this;
    }

    public getRequestAsString(): string {
        return "{}";
    }
}
