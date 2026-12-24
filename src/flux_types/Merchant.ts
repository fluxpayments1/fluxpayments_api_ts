import { Currency } from './Currency';
import { FluxType } from './FluxType';
import { IMerchant } from './IMerchant';
import { Wallet } from './Wallet';

export class Merchant extends FluxType implements IMerchant {
    obName: string = "Merchant";

    getDispName(): string {
        return this.businessName
    }

    public serialize() {
        return {
            id: this.id,
            merchantApproved: this.merchantApproved,
            isTaxEnabled: this.isTaxEnabled,
            enableACH: this.enableACH,
            passwordHash: this.passwordHash,
            ssnToken: this.ssnToken,
            firstName: this.firstName,
            middleName: this.middleName,
            lastName: this.lastName,
            businessType: this.businessType,
            ein: this.ein,
            creationTime: this.creationTime,
            runningBalance: this.runningBalance,
            pendingBalance: this.pendingBalance,
            settledBalance: this.settledBalance,
            failedLoginAttempts: this.failedLoginAttempts,
            streetAddress: this.streetAddress,
            country: this.country,
            zipcode: this.zipcode,
            addressState: this.addressState,
            defaultCurrency: this.defaultCurrency,
            city: this.city,
            nabMerchantkey: this.nabMerchantkey,
            creditCardCost: this.creditCardCost,
            merchantLogo: this.merchantLogo,
            debitCardCost: this.debitCardCost,
            visaMoneyTransferCost: this.visaMoneyTransferCost,
            masterCardMoneyTransferCost: this.masterCardMoneyTransferCost,
            achCost: this.achCost,
            phoneNumber: this.phoneNumber,
            businessName: this.businessName,
            businessDescription: this.businessDescription,
            objectType: this.objectType,
            serviceCategory: this.serviceCategory,
            processingFeeEnabled: this.processingFeeEnabled,
            processingFeeRate: this.processingFeeRate,
            amexProcessingFeeRate: this.amexProcessingFeeRate,
            amexProcessingFeeFlatAmount: this.amexProcessingFeeFlatAmount,
            achProcessingFeeRate: this.achProcessingFeeRate,
            cryptoProcessingFeeRate: this.cryptoProcessingFeeRate,
            serviceFeeRate: this.serviceFeeRate,
            documentName: this.documentName,
            documentToken: this.documentToken,
            displayEmail: this.displayEmail,
            processingFeeAuthAmount: this.processingFeeAuthAmount,
            processingFeeFlatAmount: this.processingFeeFlatAmount,
            paymentLinkColor: this.paymentLinkColor,
            defaultTaxRateId: this.defaultTaxRateId,
            cryptoWallets: this.cryptoWallets,
            cryptoCurrencies: this.cryptoCurrencies,
            passthroughAchFeeEnabled: this.passthroughAchFeeEnabled,
            passthroughCardFeeEnabled: this.passthroughCardFeeEnabled,
            invoiceThankYouMessage: this.invoiceThankYouMessage,
            defaultSuppressEmail: this.defaultSuppressEmail,
            defaultSuppressReceiptAndInvoice: this.defaultSuppressReceiptAndInvoice,
            defaultSuppressMerchantReceipt: this.defaultSuppressMerchantReceipt,
            cardIntakeTermsText: this.cardIntakeTermsText,
            checkoutTermsUrl: this.checkoutTermsUrl,
            checkoutRefundPolicyUrl: this.checkoutRefundPolicyUrl,
            checkoutPrivacyUrl: this.checkoutPrivacyUrl,
            checkoutRefundPolicyText: this.checkoutRefundPolicyText,
            checkoutAuthText: this.checkoutAuthText,
            statementDescriptor: this.statementDescriptor,
            cardFieldSites: this.cardFieldSites
        };
    }

    id: number;
    merchantApproved: boolean;
    isTaxEnabled: boolean;
    enableACH: boolean;
    processingFeeEnabled: boolean;
    processingFeeRate: number;
    /** AMEX-specific rate. The checkout posts the AMEX-inclusive price as the
     *  headline and discounts non-AMEX brands off it, so this MUST reach the
     *  browser — without it the AMEX price silently equals the standard one. */
    amexProcessingFeeRate: number;
    amexProcessingFeeFlatAmount: number;
    achProcessingFeeRate: number;
    cryptoProcessingFeeRate: number;
    serviceFeeRate: number;
    processingFeeFlatAmount: number;
    processingFeeAuthAmount: number;
    passwordHash: string;
    ssnToken: string;
    displayEmail: string;
    firstName: string;
    middleName: string;
    merchantLogo: string;
    lastName: string;
    businessType: string;
    ein: string;
    creationTime: Date;
    runningBalance: number;
    pendingBalance: number;
    settledBalance: number;
    failedLoginAttempts: number;
    streetAddress: string;
    country: string;
    zipcode: string;
    addressState: string;
    defaultCurrency: string;
    city: string;
    nabMerchantkey: number;
    creditCardCost: number;
    debitCardCost: number;
    visaMoneyTransferCost: number;
    masterCardMoneyTransferCost: number;
    achCost: number;
    phoneNumber: string;
    businessName: string;
    businessDescription: string;
    serviceCategory: string;
    documentName: string;
    documentToken: string;
    paymentLinkColor: string;
    defaultTaxRateId: number;
    cryptoWallets: Wallet   [];
    cryptoCurrencies: Currency[];
    passthroughAchFeeEnabled: boolean;
    passthroughCardFeeEnabled: boolean;
    invoiceThankYouMessage: string;
    defaultSuppressEmail: boolean;
    defaultSuppressReceiptAndInvoice?: boolean;
    defaultSuppressMerchantReceipt?: boolean;
    cardIntakeTermsText: string;
    // Checkout policies (card-network underwriting): the merchant-of-record's
    // own terms/refund/privacy, disclosed + accepted at OTPL checkout.
    checkoutTermsUrl: string;
    checkoutRefundPolicyUrl: string;
    checkoutPrivacyUrl: string;
    checkoutRefundPolicyText: string;
    /**
     * The sentence the customer ticks at checkout to authorize the charge.
     * Placeholders {{merchantName}} and {{amount}} are resolved on the payment
     * page. Blank = the platform default, which the guest payment-link load
     * fills in. Merchant-editable (Checkout tab).
     */
    checkoutAuthText: string;
    /**
     * What the cardholder sees on their bank statement. Merchant-editable —
     * an unrecognizable descriptor is a leading cause of "I don't recognize
     * this charge" chargebacks, so it is in serialize().
     */
    statementDescriptor: string;
    /**
     * The websites that may use this merchant's hosted card fields, commas or new lines between them
     * (change ticket #335). Merchant-editable (Checkout tab), so it is in serialize(): a field that is
     * not listed there is left out of the update without a word, and the portal says "Changes saved".
     * "" = every website. Left out of a request unless it was set.
     */
    cardFieldSites?: string;
    protected objectType: string = "merchant";

    public constructor(merchant?: Partial<Merchant>) {
        super(merchant, Merchant);
        Object.assign(this, merchant);
    }
}
