import { ResponseBodyBase } from "./ResponseBodyBase";

/** One subscription as the portal's subscription page shows it (hand-built server maps). */
export interface SubscriptionDetailResult {
    subscription?: any;
    account?: any;
    product?: any;
    paymentLink?: any;
    /** The card the next charge uses: brand, last4, expMonth, expYear. */
    card?: any;
    savedCards?: any[];
    transactions?: any[];
    retryAttempts?: any[];
    /** The next few charge dates (ISO). */
    upcoming?: string[];
    /** cancel / defer / reschedule / changeCard booleans, plus scheduleBlockedReason. */
    actions?: any;
    /** Set by manageSubscription: what changed, in plain words. */
    note?: string;
    /** The card form sent from the page that the customer has not used yet: id, url, createdAt. */
    cardForm?: any;
    /** What Flux will do about a failed payment; absent when nothing is being retried. */
    retryPlan?: any;
    /**
     * Sandbox accounts only (absent on a live account): the subscription test tools' state.
     * `outcome` (the simulated issuer code, 'APPROVE' when none), `outcomes` (the codes on offer,
     * each {code, label, amount, retried, whatHappens}), `renewNow` / `runRetryNow` (whether each
     * tool can run now), `renewNowBlockedReason`, `cardRetryAttemptsLast30Days`, `cardRetryLimit`.
     */
    sandbox?: SubscriptionSandboxState;
    /**
     * The subscription's price changes, newest first: changedAt, previousPrice, newPrice,
     * nextChargeAmount, effectiveFrom, note (the merchant's reason). Empty when never changed.
     */
    priceHistory?: SubscriptionPriceChange[];
    /**
     * The subscription's tax changes, newest first (change ticket #246). Empty when never changed.
     * The subscription itself carries pricePerPeriod, taxPerPeriod, taxRate (percent),
     * taxEnteredAs ('RATE' | 'AMOUNT' | 'NONE') and taxRatesId.
     */
    taxHistory?: SubscriptionTaxChange[];
}

export interface SubscriptionPriceChange {
    changedAt?: string | null;
    previousPrice?: string | null;
    newPrice?: string | null;
    nextChargeAmount?: string | null;
    effectiveFrom?: string | null;
    note?: string | null;
    addendumId?: number | null;
    /** The tax with the change (#246); only on changes made since. */
    previousTax?: string | null;
    newTax?: string | null;
    newTaxRate?: string | null;
    taxEnteredAs?: string | null;
}

export interface SubscriptionTaxChange {
    changedAt?: string | null;
    previousTax?: string | null;
    previousTaxRate?: string | null;
    previousTaxEnteredAs?: string | null;
    newTax?: string | null;
    newTaxRate?: string | null;
    newTaxEnteredAs?: string | null;
    /** The saved rate's name when a saved rate was chosen. */
    taxRateName?: string | null;
    pricePerPeriod?: string | null;
    nextChargeAmount?: string | null;
    effectiveFrom?: string | null;
    note?: string | null;
    addendumId?: number | null;
}

export interface SubscriptionSandboxOutcome {
    code: string;
    label: string;
    /** The amount the processor sandbox is charged to get this code; null for APPROVE. */
    amount?: string | null;
    /** Whether Smart Retry retries this decline; null for APPROVE. */
    retried?: boolean | null;
    whatHappens?: string;
}

export interface SubscriptionSandboxState {
    outcome?: string;
    outcomes?: SubscriptionSandboxOutcome[];
    renewNow?: boolean;
    renewNowBlockedReason?: string;
    runRetryNow?: boolean;
    cardRetryAttemptsLast30Days?: number;
    cardRetryLimit?: number;
}

/** Explicit whitelist: a key the backend adds is dropped until it is named here. */
export class SubscriptionDetailResponse extends ResponseBodyBase {
    private result: SubscriptionDetailResult = {};

    constructor() {
        super();
    }

    public setResponseJSON(jsonString: string): SubscriptionDetailResponse {
        const p = JSON.parse(jsonString);
        this.result = {
            subscription: p.subscription ?? undefined,
            account: p.account ?? undefined,
            product: p.product ?? undefined,
            paymentLink: p.paymentLink ?? undefined,
            card: p.card ?? undefined,
            savedCards: p.savedCards ?? undefined,
            transactions: p.transactions ?? undefined,
            retryAttempts: p.retryAttempts ?? undefined,
            upcoming: p.upcoming ?? undefined,
            actions: p.actions ?? undefined,
            note: p.note ?? undefined,
            cardForm: p.cardForm ?? undefined,
            retryPlan: p.retryPlan ?? undefined,
            sandbox: p.sandbox ?? undefined,
            priceHistory: p.priceHistory ?? undefined,
            taxHistory: p.taxHistory ?? undefined,
        };
        return this;
    }

    public getClientReturnValue(): SubscriptionDetailResult {
        return this.result;
    }
}
