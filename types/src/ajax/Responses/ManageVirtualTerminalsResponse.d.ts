import { ResponseBodyBase } from "./ResponseBodyBase";
/** One virtual terminal as the portal shows it. The password and session tokens never leave the server. */
export interface VirtualTerminalRow {
    id: number;
    name: string;
    /** ACTIVE | DISABLED */
    status: string;
    /** The terminal's link (`.../terminal#<key>`). Whoever holds it can try to sign in. */
    url: string | null;
    codeEmail: string | null;
    /** Largest single payment the terminal may take; null = no limit. */
    singlePaymentLimit: number | null;
    sendReceiptDefault: boolean;
    locked: boolean;
    lockedAt: number | null;
    /** sign_in_failures | merchant */
    lockReason: string | null;
    failedAttempts: number;
    /** New cards are paused after too many declines (the decline brake). */
    cardsPaused: boolean;
    createdAt: number | null;
    lastSignInAt: number | null;
    lastSignInIp: string | null;
    passwordChangedAt: number | null;
    /**
     * How the terminal is signed in to (change ticket #83): PASSWORD (email + password set),
     * PASSWORD_NOT_SET (email, the password is set from the emailed link), PORTAL_ONLY (no email:
     * opened only with `openSession`).
     */
    signInMode?: string;
    passwordSet?: boolean;
    /** When the live set-password link was emailed, and until when it works; null when none is live. */
    passwordLinkSentAt?: number | null;
    passwordLinkExpiresAt?: number | null;
}
/** One line of a terminal's history, newest first. */
export interface VirtualTerminalAuditRow {
    at: number | null;
    action: string;
    detail: string | null;
    actorMacId: number | null;
    actingAs: boolean;
    ip: string | null;
}
/** One order taken on the terminal, newest first. */
export interface VirtualTerminalOrderRow {
    paymentLinkId: number;
    createdAt: number | null;
    total: number | null;
    /** PAID | CANCELLED | NOT_PAID */
    status: string;
    transactionId: number | null;
    customerName: string | null;
    cardBrand: string | null;
    lastFour: string | null;
}
export interface ManageVirtualTerminalsResult {
    /** false = refused: `message` says why, in words for the person. */
    ok: boolean;
    reason: string | null;
    message: string | null;
    terminals: VirtualTerminalRow[];
    terminal: VirtualTerminalRow | null;
    history: VirtualTerminalAuditRow[];
    orders: VirtualTerminalOrderRow[];
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    /** This login may open the terminal signed in from the portal (action `openSession`). */
    canOpenSession: boolean;
    /**
     * `openSession` only: the terminal link with a one-time code after the key
     * (`.../terminal#<key>&h=<code>`), good for 60 seconds and one session. Open it at once; never store it.
     */
    openUrl: string | null;
    maxTerminals: number;
}
export declare class ManageVirtualTerminalsResponse extends ResponseBodyBase {
    private result;
    constructor();
    setResponseJSON(jsonString: string): ManageVirtualTerminalsResponse;
    getClientReturnValue(): ManageVirtualTerminalsResult;
}
