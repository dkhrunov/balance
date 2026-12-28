import { decodeTransactionCursor, encodeTransactionCursor } from './transaction-cursor';

describe('transaction cursor', () => {
    it('round-trips PostgreSQL timestamps at microsecond precision', () => {
        const cursor = {
            transactionDate: '2026-09-10T08:09:10.123456Z',
            createdAt: '2026-09-10T08:09:10.654321Z',
            id: 'transaction-id',
        };

        expect(decodeTransactionCursor(encodeTransactionCursor(cursor))).toEqual(cursor);
    });
});
