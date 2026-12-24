import { Currency } from './Currency';
import { Wallet } from './Wallet';

export interface IMerchant {
    id: number;
    merchantApproved: boolean;
    isTaxEnabled: boolean;
    enableACH: boolean;
    passwordHash: string;
    ssnToken: string;
    displayEmail: string;
    firstName: string;
    middleName: string;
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
    processingFeeAuthAmount: number;
    addressState: string;
    defaultCurrency: string;
    city: string;
    nabMerchantkey: number;
    creditCardCost: number;
    debitCardCost: number;
    visaMoneyTransferCost: number;
    processingFeeEnabled: boolean;
    processingFeeRate: number;
    achProcessingFeeRate: number;
    cryptoProcessingFeeRate: number;
    serviceFeeRate: number;
    masterCardMoneyTransferCost: number;
    achCost: number;
    phoneNumber: string;
    businessName: string;
    businessDescription: string;
    serviceCategory: string;
    documentName: string;
    documentToken: string;
    processingFeeFlatAmount: number;
    merchantLogo: string;
    paymentLinkColor: string;
    defaultTaxRateId: number;
    cryptoWallets: Wallet[];
    cryptoCurrencies: Currency[];
    passthroughAchFeeEnabled: boolean;
    passthroughCardFeeEnabled: boolean;
    invoiceThankYouMessage: string;
    defaultSuppressEmail: boolean;
    defaultSuppressReceiptAndInvoice?: boolean;
    defaultSuppressMerchantReceipt?: boolean;
    // Checkout policies (card-network underwriting) — merchant's own pages/text
    checkoutTermsUrl?: string;
    checkoutRefundPolicyUrl?: string;
    checkoutPrivacyUrl?: string;
    checkoutRefundPolicyText?: string;
    /** Checkout authorization sentence; {{merchantName}} / {{amount}} placeholders. Blank = platform default. */
    checkoutAuthText?: string;
    /** Cardholder-facing statement descriptor. Merchant-editable. */
    statementDescriptor?: string;
    /** Websites that may use the hosted card fields; "" = every website. Merchant-editable. */
    cardFieldSites?: string;
}
