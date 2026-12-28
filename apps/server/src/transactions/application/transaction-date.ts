const TRANSACTION_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

/** Clock skew allowed between a device and the server, in milliseconds. */
export const TRANSACTION_DATE_FUTURE_SKEW_MS = 60_000;

/**
 * Parses an ISO-8601 **Transaction date**.
 * A calendar day alone is rejected. `Z` and a numeric offset are accepted.
 *
 * @param value Candidate wire value.
 * @returns The parsed date, or `null` when the value is invalid.
 */
export function parseTransactionDate(value: string): Date | null {
    if (!TRANSACTION_DATE_PATTERN.test(value)) {
        return null;
    }

    const transactionDate = new Date(value);

    if (Number.isNaN(transactionDate.getTime())) {
        return null;
    }

    return transactionDate;
}

/**
 * Checks a transaction date against the allowed future clock skew.
 *
 * @param transactionDate Candidate **Transaction date**.
 * @param now Server clock.
 * @returns Whether the date is more than {@link TRANSACTION_DATE_FUTURE_SKEW_MS} ahead of `now`.
 */
export function isTransactionDateInFuture(transactionDate: Date, now: Date): boolean {
    return transactionDate.getTime() > now.getTime() + TRANSACTION_DATE_FUTURE_SKEW_MS;
}
