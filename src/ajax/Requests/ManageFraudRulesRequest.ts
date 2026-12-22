import { RequestBodyBase } from "./RequestBodyBase";

/**
 * One call of manageFraudRulesWeb (Flux Guard, change ticket fluxpayments1/flux_container#309): the
 * portal's management of the business's own fraud rules.
 *
 * `action` = overview | saveRule | setMode | deleteRule | reorder | saveList |
 * deleteList | addItems | removeItems | saveSettings | tryPayment.
 * `rule` is a rule as the server reads it ({name, mode, action, hard, channels, when}); `facts` is
 * the payment tryPayment describes. Never put a card number here: a card on a list is its saved-card
 * id, a card range at most 8 digits. `updatedAt` (saveRule of an existing rule, and setMode) = the
 * rule's own `updatedAt` as the overview gave it: when somebody changed the rule since, the server
 * refuses with reason `changed` and writes nothing. Left out, the change is saved as it always was.
 */
export interface ManageFraudRulesOpts {
    action: string;
    ruleId?: number;
    listId?: number;
    rule?: any;
    mode?: string;
    updatedAt?: number;
    order?: number[];
    name?: string;
    type?: string;
    items?: string[];
    hardFailClosed?: boolean;
    facts?: any;
}

/** Body of manageFraudRulesWeb. Only the keys the caller supplied are sent. */
export class ManageFraudRulesRequest extends RequestBodyBase {
    private opts: ManageFraudRulesOpts = { action: "overview" };

    constructor() { super(); }

    public loadClientData(opts?: ManageFraudRulesOpts) {
        this.opts = opts || { action: "overview" };
        return this;
    }

    public getRequestAsString(): string {
        const o: any = this.opts || { action: "overview" };
        const body: any = { action: o.action || "overview" };
        for (const k of ["ruleId", "listId", "rule", "mode", "updatedAt", "order", "name", "type", "items", "hardFailClosed", "facts"]) {
            if (o[k] !== undefined && o[k] !== null) body[k] = o[k];
        }
        return JSON.stringify(body);
    }
}
