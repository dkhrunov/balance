import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { isTransactionDateInFuture, parseTransactionDate } from './transaction-date';

/**
 * Validates a **Transaction date** for a write operation.
 *
 * @param value Wire `transactionDate`.
 * @param now Server clock.
 * @returns The transaction date in ISO-8601 UTC format with `Z`.
 * @throws {BadRequestException} When the date is invalid or too far ahead of `now`.
 */
export function validateTransactionDate(value: string, now: Date): string {
    const transactionDate = parseTransactionDate(value);

    if (!transactionDate) {
        throw new BadRequestException({
            code: TRANSACTION_ERROR_CODES.validationFailed,
            message: 'transactionDate must be an ISO-8601 instant',
            details: {},
        });
    }

    if (isTransactionDateInFuture(transactionDate, now)) {
        throw new BadRequestException({
            code: TRANSACTION_ERROR_CODES.futureDate,
            message: 'Transaction date must not be in the future',
            details: {},
        });
    }

    return transactionDate.toISOString();
}
