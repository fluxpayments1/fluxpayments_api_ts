import { FluxType } from './FluxType';
import { IDiscount } from './IDiscount';

export class Discount extends FluxType implements IDiscount {
    obName: string = "Discount";

    public serialize() {
        return {
            id: this.id,
            uniqueId: this.uniqueId,
            metadata: this.metadata,
            objectType: this.objectType,
            name: this.name,
            amount: this.amount,
            discountType: this.discountType,
            // Change ticket #224: which payments of a subscription or payment plan it covers.
            ...(this.duration !== undefined ? { duration: this.duration } : {}),
            ...(this.durationPayments !== undefined ? { durationPayments: this.durationPayments } : {})
        };
    }

    /** FIRST_PAYMENT (or unset) = the checkout payment only; PAYMENTS = the first durationPayments; EVERY_PAYMENT. */
    duration?: 'FIRST_PAYMENT' | 'PAYMENTS' | 'EVERY_PAYMENT' | null;
    durationPayments?: number | null;

    uniqueId: string;
    id: number;
    metadata: string;
    name: string;
    amount: number;
    discountType: 'PERCENTAGE' | 'AMOUNT';
    protected objectType: string = "discount";

    getDispName(): string {
        return this.name || "";
    }

    public constructor(discount?: Partial<Discount>) {
        super(discount, Discount);
        Object.assign(this, discount);
    }
}
