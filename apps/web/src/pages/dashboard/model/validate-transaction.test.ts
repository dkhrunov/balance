import { describe, expect, it } from 'vitest';
import { validateTransaction } from './validate-transaction';

describe('validateTransaction', () => {
    it('rejects invalid date', () => {
        expect(
            validateTransaction({
                amount: '10.00',
                currency: 'USD',
                transactionDate: '2026/01/01',
            }),
        ).toEqual({ ok: false, error: 'transactions.validation.date' });
    });

    it('rejects non-positive amount', () => {
        expect(
            validateTransaction({
                amount: '0',
                currency: 'USD',
                transactionDate: '2026-01-01T00:00:00.000Z',
            }),
        ).toEqual({ ok: false, error: 'transactions.validation.amountPositive' });
    });

    it('rejects invalid amount', () => {
        expect(
            validateTransaction({
                amount: 'abc',
                currency: 'USD',
                transactionDate: '2026-01-01T00:00:00.000Z',
            }),
        ).toEqual({ ok: false, error: 'transactions.validation.amount' });
    });

    it('returns normalized amount', () => {
        expect(
            validateTransaction({
                amount: '12.5',
                currency: 'USD',
                transactionDate: '2026-01-01T00:00:00.000Z',
            }),
        ).toEqual({ ok: true, amount: '12.50' });
    });
});
