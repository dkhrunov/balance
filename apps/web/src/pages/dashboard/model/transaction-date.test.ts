import { describe, expect, it } from 'vitest';
import { toISODate } from '../../../shared/lib/date';
import { resolveTransactionDate } from './transaction-date';

describe('resolveTransactionDate', () => {
    const now = new Date(2026, 11, 22, 15, 4, 5, 6);

    it('stores local midnight for a past day', () => {
        expect(resolveTransactionDate('2026-12-21', now)).toBe(new Date(2026, 11, 21).toISOString());
    });

    it('stores local midnight for today', () => {
        expect(resolveTransactionDate('2026-12-22', now)).toBe(new Date(2026, 11, 22).toISOString());
    });

    it('stores local midnight when the correction day changes', () => {
        const stored = '2026-12-19T08:00:00.000Z';

        expect(resolveTransactionDate('2026-12-21', now, stored)).toBe(new Date(2026, 11, 21).toISOString());
    });

    it('keeps the stored instant when the correction day did not change', () => {
        const stored = '2026-12-21T08:00:00.000Z';

        expect(resolveTransactionDate(toISODate(stored), now, stored)).toBe(stored);
    });

    it('rejects a future or unreadable day', () => {
        expect(resolveTransactionDate('2026-12-23', now)).toBeNull();
        expect(resolveTransactionDate('2026-13-01', now)).toBeNull();
        expect(resolveTransactionDate('not-a-date', now)).toBeNull();
    });
});
