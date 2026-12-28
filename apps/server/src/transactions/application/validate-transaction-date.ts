import { BadRequestException } from '@nestjs/common';
import { fromISOTimestamp, toISOTimestamp } from '@balance/date';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';

/** Clock skew allowed between a device and the server, in milliseconds. */
const TRANSACTION_DATE_FUTURE_SKEW_MS = 60_000;

/**
 * Checks a transaction date against the allowed future clock skew.
 *
 * @param transactionDate Candidate **Transaction date**.
 * @param now Server clock.
 * @returns Whether the date is more than {@link TRANSACTION_DATE_FUTURE_SKEW_MS} ahead of `now`.
 */
function isTransactionDateInFuture(transactionDate: Date, now: Date): boolean {
    return transactionDate.getTime() > now.getTime() + TRANSACTION_DATE_FUTURE_SKEW_MS;
}

/**
 * Validates a **Transaction date** for a write operation.
 *
 * @param value Wire `transactionDate`.
 * @param now Server clock.
 * @returns The transaction date in ISO-8601 UTC format with `Z`.
 * @throws {BadRequestException} When the date is invalid or too far ahead of `now`.
 */
export function validateTransactionDate(value: string, now: Date): string {
    const transactionDate = fromISOTimestamp(value);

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

    return toISOTimestamp(transactionDate);
}
