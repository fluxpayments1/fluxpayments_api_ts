import { RequestBodyBase } from "./RequestBodyBase";
/**
 * One call of manageVirtualTerminalsWeb (change ticket fluxpayments1/flux_container#61): the
 * portal's management of a business's virtual terminals.
 *
 * `action` = list | get | create | update | unlock | clearCardPause | endSessions | newLink |
 * turnOff | turnOn | delete | openSession | sendPasswordEmail. `terminalId` names the terminal for
 * every action but list and create. On update a field left undefined is left as it is;
 * `noLimit: true` removes the single-payment limit. `openSession` (change ticket #77) answers
 * `openUrl`: the terminal link with a one-time code after the key, which opens the terminal already
 * signed in.
 *
 * There is no password here (change ticket #83): the portal never sets a terminal's password. The
 * server emails the terminal's `codeEmail` a one-time link (on create, on a new email, and on
 * `sendPasswordEmail`) and the person who uses the terminal chooses the password there. A
 * terminal with no `codeEmail` is opened only with `openSession`.
 */
export interface ManageVirtualTerminalsOpts {
    action: string;
    terminalId?: number;
    name?: string;
    /**
     * Where the set-password link and the 8-digit sign-in codes are emailed. Optional: on create,
     * leave it out for a terminal opened only from the portal; on update, `""` removes it (which
     * also clears the password) and a new address clears the password and is emailed a link.
     */
    codeEmail?: string;
    singlePaymentLimit?: number | string;
    noLimit?: boolean;
    sendReceiptDefault?: boolean;
}
/** Body of manageVirtualTerminalsWeb. Only the keys the caller supplied are sent. */
export declare class ManageVirtualTerminalsRequest extends RequestBodyBase {
    private opts;
    constructor();
    loadClientData(opts?: ManageVirtualTerminalsOpts): this;
    getRequestAsString(): string;
}
