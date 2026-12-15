export interface IDiscount {
    id?: number;
    uniqueId?: string;
    metadata?: string;
    name: string;
    amount: number;
    discountType: 'PERCENTAGE' | 'AMOUNT';
    duration?: 'FIRST_PAYMENT' | 'PAYMENTS' | 'EVERY_PAYMENT' | null;
    durationPayments?: number | null;
}
