import { ResponseBodyBase } from "./ResponseBodyBase";

/** Where a saved card came from: a code, words for a person, and whether it rests on link data a caller could write. */
export interface CardStoredFrom {
    kind: string;
    label: string;
    inferred: boolean;
    /** The link the card was saved through, when it is this business's. */
    link?: CardVaultLink;
    /** The virtual terminal the card was keyed on. */
    terminal?: CardVaultLink;
    /** The payment or card check the card was most likely saved with. */
    transaction?: CardVaultLink;
}

/** A record the card page links to: `type` is the portal page (Invoice, Transaction, VirtualTerminal, ...). */
export interface CardVaultLink {
    type: string;
    id: number;
    title: string;
}

/** One row of the card vault list (change ticket fluxpayments1/flux_container#225). */
export interface CardVaultRow {
    id: number;
    customerId: number | null;
    customerName: string | null;
    customerEmail: string | null;
    customerRemoved: boolean;
    cardBrand: string | null;
    lastFour: string | null;
    expMonth: string | null;
    expYear: string | null;
    bankAccount: boolean;
    /** "expired", "soon" (ends within the list's `expiringWithinDays`) or null (later, no expiry, a bank account). Change ticket #244. */
    expiryStatus: "expired" | "soon" | null;
    /** Epoch millis. */
    savedAt: number | null;
    removed: boolean;
    defaultCard: boolean;
    /** CONFIRMED, RECHECKING, EXISTING_CUSTOMER, NOT_VERIFIED, REPLACED or REMOVED. */
    state: string;
    stateLabel: string;
    storedFrom: CardStoredFrom | null;
}

export interface CardVaultCharge {
    id: number;
    type: string | null;
    status: string | null;
    total: string | null;
    currency: string | null;
    createdAt: number | null;
    subscriptionId: number | null;
}

export interface CardVaultSubscription {
    id: number;
    status: string | null;
    cancelled: boolean;
    nextChargeAt: number | null;
    amount: string | null;
    period: string | null;
    productName: string | null;
}

export interface CardVaultChargingLink extends CardVaultLink {
    status: string | null;
    total: string | null;
    createdAt: number | null;
}

export interface CardVaultOtherRow {
    id: number;
    customerId: number | null;
    customerName: string | null;
    customerEmail: string | null;
    removed: boolean;
    stateLabel: string;
    savedAt: number | null;
}

export interface CardVaultForthClient extends CardVaultLink {
    /** Forth bills the customer's default card; true when that is this card. */
    billsThisCard: boolean;
}

/** One saved card with its history. */
export interface CardVaultCard {
    id: number;
    cardBrand: string | null;
    lastFour: string | null;
    expMonth: string | null;
    expYear: string | null;
    bankAccount: boolean;
    savedAt: number | null;
    removed: boolean;
    customer: { id: number | null; name: string | null; email: string | null; removed: boolean } | null;
    defaultCard: boolean;
    state: string;
    stateLabel: string;
    lastCheckAt: number | null;
    nextCheckAt: number | null;
    checkError: string | null;
    storedFrom: CardStoredFrom | null;
    consent: {
        acceptedAt: number | null;
        agreementText: string | null;
        pushConsent: boolean;
        pullConsent: boolean;
        transferConsentAt: number | null;
    } | null;
    charges: CardVaultCharge[];
    subscriptions: CardVaultSubscription[];
    linksCharging: CardVaultChargingLink[];
    otherRows: CardVaultOtherRow[];
    forthClients: CardVaultForthClient[];
    /** Sections this viewer may not see (their list is then empty): 'charges', 'subscriptions', 'linksCharging', 'forthClients'. */
    hiddenSections: string[];
}

/** getCardVaultWeb: a page of the business's saved cards ("list"), or one card ("get"). */
export interface CardVault {
    action: string;
    total: number;
    page: number;
    pageSize: number;
    /** The sort, expiry view and "soon" window a list used (change ticket #244); null on "get" or an older server. */
    sort: string | null;
    expiry: string | null;
    expiringWithinDays: number | null;
    cards: CardVaultRow[];
    card: CardVaultCard | null;
}

const text = (v: any): string | null => (v == null || v === '' ? null : String(v));
const num = (v: any): number | null => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
const list = <T>(v: any, f: (x: any) => T): T[] => (Array.isArray(v) ? v.filter((x: any) => x != null).map(f) : []);

const link = (v: any): CardVaultLink | undefined =>
    v && typeof v === 'object' && v.type != null && v.id != null
        ? { type: String(v.type), id: Number(v.id), title: String(v.title ?? '') }
        : undefined;

const storedFrom = (v: any): CardStoredFrom | null => {
    if (!v || typeof v !== 'object' || v.kind == null) return null;
    const out: CardStoredFrom = { kind: String(v.kind), label: String(v.label ?? ''), inferred: v.inferred === true };
    const l = link(v.link);
    const t = link(v.terminal);
    const x = link(v.transaction);
    if (l) out.link = l;
    if (t) out.terminal = t;
    if (x) out.transaction = x;
    return out;
};

/** Whitelist parse: a key the backend adds is dropped until it is named here. */
export class GetCardVaultResponse extends ResponseBodyBase {
    private result: CardVault = {
        action: 'list', total: 0, page: 1, pageSize: 25, sort: null, expiry: null, expiringWithinDays: null, cards: [], card: null,
    };

    constructor() {
        super();
    }

    public setResponseJSON(jsonString: string): GetCardVaultResponse {
        const p = JSON.parse(jsonString);
        const c = p.card;
        this.result = {
            action: String(p.action ?? 'list'),
            total: Number(p.total ?? 0),
            page: Number(p.page ?? 1),
            pageSize: Number(p.pageSize ?? 25),
            sort: text(p.sort),
            expiry: text(p.expiry),
            expiringWithinDays: num(p.expiringWithinDays),
            cards: list(p.cards, (r: any): CardVaultRow => ({
                id: Number(r.id),
                customerId: num(r.customerId),
                customerName: text(r.customerName),
                customerEmail: text(r.customerEmail),
                customerRemoved: r.customerRemoved === true,
                cardBrand: text(r.cardBrand),
                lastFour: text(r.lastFour),
                expMonth: text(r.expMonth),
                expYear: text(r.expYear),
                bankAccount: r.bankAccount === true,
                expiryStatus: r.expiryStatus === 'expired' || r.expiryStatus === 'soon' ? r.expiryStatus : null,
                savedAt: num(r.savedAt),
                removed: r.removed === true,
                defaultCard: r.defaultCard === true,
                state: String(r.state ?? ''),
                stateLabel: String(r.stateLabel ?? ''),
                storedFrom: storedFrom(r.storedFrom),
            })),
            card: c && typeof c === 'object' ? {
                id: Number(c.id),
                cardBrand: text(c.cardBrand),
                lastFour: text(c.lastFour),
                expMonth: text(c.expMonth),
                expYear: text(c.expYear),
                bankAccount: c.bankAccount === true,
                savedAt: num(c.savedAt),
                removed: c.removed === true,
                customer: c.customer && typeof c.customer === 'object' ? {
                    id: num(c.customer.id),
                    name: text(c.customer.name),
                    email: text(c.customer.email),
                    removed: c.customer.removed === true,
                } : null,
                defaultCard: c.defaultCard === true,
                state: String(c.state ?? ''),
                stateLabel: String(c.stateLabel ?? ''),
                lastCheckAt: num(c.lastCheckAt),
                nextCheckAt: num(c.nextCheckAt),
                checkError: text(c.checkError),
                storedFrom: storedFrom(c.storedFrom),
                consent: c.consent && typeof c.consent === 'object' ? {
                    acceptedAt: num(c.consent.acceptedAt),
                    agreementText: text(c.consent.agreementText),
                    pushConsent: c.consent.pushConsent === true,
                    pullConsent: c.consent.pullConsent === true,
                    transferConsentAt: num(c.consent.transferConsentAt),
                } : null,
                charges: list(c.charges, (t: any): CardVaultCharge => ({
                    id: Number(t.id),
                    type: text(t.type),
                    status: text(t.status),
                    total: text(t.total),
                    currency: text(t.currency),
                    createdAt: num(t.createdAt),
                    subscriptionId: num(t.subscriptionId),
                })),
                subscriptions: list(c.subscriptions, (s: any): CardVaultSubscription => ({
                    id: Number(s.id),
                    status: text(s.status),
                    cancelled: s.cancelled === true,
                    nextChargeAt: num(s.nextChargeAt),
                    amount: text(s.amount),
                    period: text(s.period),
                    productName: text(s.productName),
                })),
                linksCharging: list(c.linksCharging, (l: any): CardVaultChargingLink => ({
                    type: String(l.type ?? ''),
                    id: Number(l.id),
                    title: String(l.title ?? ''),
                    status: text(l.status),
                    total: text(l.total),
                    createdAt: num(l.createdAt),
                })),
                otherRows: list(c.otherRows, (o: any): CardVaultOtherRow => ({
                    id: Number(o.id),
                    customerId: num(o.customerId),
                    customerName: text(o.customerName),
                    customerEmail: text(o.customerEmail),
                    removed: o.removed === true,
                    stateLabel: String(o.stateLabel ?? ''),
                    savedAt: num(o.savedAt),
                })),
                forthClients: list(c.forthClients, (f: any): CardVaultForthClient => ({
                    type: String(f.type ?? 'ForthClient'),
                    id: Number(f.id),
                    title: String(f.title ?? ''),
                    billsThisCard: f.billsThisCard === true,
                })),
                hiddenSections: list(c.hiddenSections, (h: any): string => String(h)),
            } : null,
        };
        return this;
    }

    public getClientReturnValue(): CardVault {
        return this.result;
    }
}
