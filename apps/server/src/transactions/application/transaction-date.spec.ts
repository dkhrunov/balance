import { isTransactionDateInFuture, parseTransactionDate } from './transaction-date';

describe('parseTransactionDate', () => {
    it('rejects a calendar day', () => {
        expect(parseTransactionDate('2026-09-01')).toBeNull();
    });

    it('parses a UTC instant', () => {
        expect(parseTransactionDate('2026-09-01T15:04:05.000Z')?.toISOString()).toBe('2026-09-01T15:04:05.000Z');
    });

    it('normalizes a numeric offset to UTC', () => {
        expect(parseTransactionDate('2026-09-01T18:04:05+03:00')?.toISOString()).toBe('2026-09-01T15:04:05.000Z');
    });
});

describe('isTransactionDateInFuture', () => {
    const now = new Date('2026-12-22T12:00:00.000Z');

    it('allows an instant 60 seconds ahead', () => {
        expect(isTransactionDateInFuture(new Date('2026-12-22T12:01:00.000Z'), now)).toBe(false);
    });

    it('rejects an instant 61 seconds ahead', () => {
        expect(isTransactionDateInFuture(new Date('2026-12-22T12:01:01.000Z'), now)).toBe(true);
    });
});
