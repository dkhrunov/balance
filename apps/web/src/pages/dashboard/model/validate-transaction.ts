import { Money } from '@balance/domain/money';
import { isValidISODateTime } from '../../../shared/lib/date';
import type { TransactionFormErrorCode } from './error-codes';

/** Raw transaction fields checked by the validator. */
export type ValidateTransactionInput = {
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
};

/** The normalized amount on success, or a form error code on failure. */
export type ValidateTransactionResult =
    | { readonly ok: true; readonly amount: string }
    | { readonly ok: false; readonly error: TransactionFormErrorCode };

/**
 * Validates amount (positive decimal for currency) and transaction date format.
 * @param input Transaction date, amount, and currency from the form.
 * @returns The normalized amount or the first validation error.
 */
export function validateTransaction(input: ValidateTransactionInput): ValidateTransactionResult {
    if (!isValidISODateTime(input.transactionDate)) {
        return { ok: false, error: 'transactions.validation.date' };
    }

    try {
        const money = Money.create(input.currency, input.amount || '0');

        if (Money.compare(money, Money.create(input.currency, '0')) <= 0) {
            return { ok: false, error: 'transactions.validation.amountPositive' };
        }

        return { ok: true, amount: money.amount };
    } catch {
        return { ok: false, error: 'transactions.validation.amount' };
    }
}
