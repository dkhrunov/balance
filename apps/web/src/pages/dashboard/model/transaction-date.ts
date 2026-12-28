import { fromISODate, isValidISOTimestamp, startOfDay, toISODate, toISOTimestamp } from '@balance/date';

/**
 * Resolves the transaction date when the member picks a local calendar day.
 * A selected day becomes midnight in the device timezone.
 * An existing transaction date is kept if it already falls on `day`.
 *
 * @param day Local calendar day `YYYY-MM-DD`.
 * @param now Device clock.
 * @param currentTransactionDate Existing transaction date.
 * @returns The ISO-8601 transaction date, or `null` when `day` is invalid or after today.
 */
export function resolveTransactionDate(day: string, now: Date, currentTransactionDate?: string): string | null {
    const date = fromISODate(day);

    if (!date) {
        return null;
    }

    if (day > toISODate(now)) {
        return null;
    }

    if (
        currentTransactionDate &&
        isValidISOTimestamp(currentTransactionDate) &&
        toISODate(currentTransactionDate) === day
    ) {
        return currentTransactionDate;
    }

    return toISOTimestamp(startOfDay(date));
}
