/*
 * Copyright (c) 2024 Flux Payment Solutions Company
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export interface IProduct {
    uniqueId?: string,
    id?: number,
    metadata?: string,
    name: string,
    description?: string,
    price: number,
    sku?: string,
    type: 'SUBSCRIPTION' | 'SERVICE' | 'PHYSICAL_PRODUCT' | 'INSTALLMENT' | 'ACCOUNT_TRANSFER',
    subscriptionInterval?: 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY',
    inventoryCount?: number,
    imageUrl?: string,
    category?: string,
    shippingFee?: number,
    serviceFee?: number,
    currency?: string,
    enableBackorderedProducts: boolean,
    enableInventoryManagement: boolean,
    hasDynamicPrice: boolean,
    installments?: number,
    trialDays?: number, // SUBSCRIPTION only: free-trial days; the first charge runs when the trial ends
    taxRatesId?: number, // catalog default rate; on an invoice line, an override for that line
    fixedTaxAmount?: number, // invoice line only: a fixed tax amount instead of a rate (0 = untaxed)
    taxRate?: number, // invoice line only (#246): a rate typed for the line, a percent (8.25), instead of a saved rate
    orderQuantity?: number, //Must be included in a transaction.
    memo?: string, //Custom memo for this product on a payment link
    discountId?: number, //Discount to apply to this product on a payment link
    discountName?: string, //Name of the applied discount (populated by backend)
    discountValue?: number, //Amount of the discount (populated by backend)
    displayOrder?: number //Per-PaymentLink line-item position (0-based, lowest first)
}