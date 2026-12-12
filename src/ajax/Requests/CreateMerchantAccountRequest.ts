import { RequestBodyBase } from "./RequestBodyBase";
import type { FeeScheduleTable } from "../Responses/GetTermsStatusResponse";

/**
 * Everything the admin dashboard's "Create merchant" form sends.
 *
 * <p>The merchant half is the same set of facts an approved application
 * carries; the CyberSource + pricing half is IDENTICAL to the approve action's
 * (rates are PERCENTAGES, 2.9 means 2.9%; the server converts each to the
 * fraction its column holds and asks before storing a value the column's scale
 * cannot keep; a blank rate or flat leaves the signup default).
 */
export interface CreateMerchantAccountOpts {
    /** The owner's portal login. Required; must not already be a login. */
    email: string;
    /** Legal name. Required. */
    businessName: string;
    dbaName?: string;
    ein?: string;
    streetAddress?: string;
    city?: string;
    state?: string;
    zip?: string;
    phone?: string;
    /** The named person on the account. Required. */
    firstName: string;
    lastName: string;

    csMerchantId: string;
    p12Password: string;
    p12PasswordConfirm: string;
    cardRatePercent?: number;
    cardFlatAmount?: number;
    amexRatePercent?: number;
    amexFlatAmount?: number;
    achRatePercent?: number;
    achFlatAmount?: number;
    /** Per-authorization fee, dollars. Blank leaves the signup default. */
    authFeeAmount?: number;
    /** Monthly platform fee, dollars. Blank leaves the column default. */
    monthlyFeeAmount?: number;
    processingFeeEnabled?: boolean;
    /** Interchange-plus merchant: every platform fee figure is hidden from them. */
    icPlus?: boolean;
    /** Save cards automatically (MERCHANT.AUTO_SAVE_CARDS): every card payment on a Flux
     *  payment page is saved to the customer as a saved card. Absent = off. */
    autoSaveCards?: boolean;
    /** Second call, after the server reported what a scale will really store. */
    acceptRounding?: boolean;
    /** Go ahead although no .p12 could be read to check the password against. */
    acceptUnverifiedP12?: boolean;
    /** A SANDBOX merchant: the platform's test CyberSource account (IS_PROD_ENV false).
     *  The csMerchantId and P12 fields are ignored; the server uses its own. */
    sandbox?: boolean;
    /** The business's VyaPay fee table, shown when it agrees to the terms in the portal
     *  (change ticket #198). Absent = VyaPay's default table. */
    feeSchedule?: FeeScheduleTable;
}

/**
 * Admin-only merchant creation (createMerchantAccount -> createMerchantAccountWeb).
 *
 * <p>Creates the merchant AND the owner's login exactly as approving an
 * application does, and emails the owner a set-your-password invite.
 */
export class CreateMerchantAccountRequest extends RequestBodyBase {
    private opts: CreateMerchantAccountOpts;

    constructor() { super(); }

    public loadClientData(opts: CreateMerchantAccountOpts) {
        this.opts = opts;
        return this;
    }

    public getRequestAsString(): string {
        const o = this.opts || ({} as CreateMerchantAccountOpts);
        return JSON.stringify({
            email: o.email,
            businessName: o.businessName,
            dbaName: o.dbaName,
            ein: o.ein,
            streetAddress: o.streetAddress,
            city: o.city,
            state: o.state,
            zip: o.zip,
            phone: o.phone,
            firstName: o.firstName,
            lastName: o.lastName,
            csMerchantId: o.csMerchantId,
            p12Password: o.p12Password,
            p12PasswordConfirm: o.p12PasswordConfirm,
            cardRatePercent: o.cardRatePercent,
            cardFlatAmount: o.cardFlatAmount,
            amexRatePercent: o.amexRatePercent,
            amexFlatAmount: o.amexFlatAmount,
            achRatePercent: o.achRatePercent,
            achFlatAmount: o.achFlatAmount,
            authFeeAmount: o.authFeeAmount,
            monthlyFeeAmount: o.monthlyFeeAmount,
            processingFeeEnabled: o.processingFeeEnabled,
            icPlus: o.icPlus,
            autoSaveCards: o.autoSaveCards,
            acceptRounding: o.acceptRounding,
            acceptUnverifiedP12: o.acceptUnverifiedP12,
            sandbox: o.sandbox,
            // Sent as a JSON string: the server checks it with its own fee-table parser.
            feeSchedule: o.feeSchedule ? JSON.stringify(o.feeSchedule) : undefined,
        });
    }
}
