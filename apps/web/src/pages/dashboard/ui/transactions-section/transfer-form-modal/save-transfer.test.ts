/* eslint-disable ai-guard/no-floating-promise -- vitest Mock#mockClear is sync but typed loosely */
import { describe, expect, it, vi } from 'vitest';
import { saveTransfer } from './save-transfer';

const { deleteTransaction, createTransfer, correctTransfer } = vi.hoisted(() => ({
    deleteTransaction: vi.fn(async (): Promise<never> => {
        await Promise.resolve();
        return {} as never;
    }),
    createTransfer: vi.fn(async (): Promise<never> => {
        await Promise.resolve();
        return {} as never;
    }),
    correctTransfer: vi.fn(async (): Promise<never> => {
        await Promise.resolve();
        return {} as never;
    }),
}));

vi.mock('../../../../../shared/api', () => ({
    TransactionsApi: {
        deleteTransaction,
        createTransfer,
        correctTransfer,
    },
}));

describe('saveTransfer', () => {
    it('creates outbound transfer from selected account', async () => {
        deleteTransaction.mockClear();
        createTransfer.mockClear();

        await saveTransfer({
            existing: null,
            type: 'TRANSFER_OUT',
            accountId: 'acc-from',
            otherAccountId: 'acc-to',
            currency: 'USD',
            amount: '15.00',
            transactionDate: '2026-01-01',
            description: '',
        });

        expect(createTransfer).toHaveBeenCalledWith({
            fromAccountId: 'acc-from',
            toAccountId: 'acc-to',
            amount: '15.00',
            currency: 'USD',
            transactionDate: '2026-01-01',
            description: undefined,
        });
    });

    it('creates inbound transfer to selected account', async () => {
        deleteTransaction.mockClear();
        createTransfer.mockClear();

        await saveTransfer({
            existing: null,
            type: 'TRANSFER_IN',
            accountId: 'acc-to',
            otherAccountId: 'acc-from',
            currency: 'USD',
            amount: '15.00',
            transactionDate: '2026-01-01',
            description: 'note',
        });

        expect(createTransfer).toHaveBeenCalledWith({
            fromAccountId: 'acc-from',
            toAccountId: 'acc-to',
            amount: '15.00',
            currency: 'USD',
            transactionDate: '2026-01-01',
            description: 'note',
        });
        expect(deleteTransaction).not.toHaveBeenCalled();
        expect(correctTransfer).not.toHaveBeenCalled();
    });

    it('replaces on edit without deleting first', async () => {
        deleteTransaction.mockClear();
        createTransfer.mockClear();
        correctTransfer.mockClear();

        await saveTransfer({
            existing: {
                id: 'tx-1',
                type: 'TRANSFER_OUT',
                accountId: 'acc-from',
                categoryId: null,
                transferGroupId: 'grp-1',
                amount: '5.00',
                currency: 'USD',
                transactionDate: '2026-01-01',
                description: '',
                version: 2,
                createdBy: 'u1',
                updatedBy: 'u1',
                deletedBy: null,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
                deletedAt: null,
            },
            type: 'TRANSFER_OUT',
            accountId: 'acc-from',
            otherAccountId: 'acc-to',
            currency: 'USD',
            amount: '15.00',
            transactionDate: '2026-01-01',
            description: '',
        });

        expect(deleteTransaction).not.toHaveBeenCalled();
        expect(createTransfer).not.toHaveBeenCalled();
        expect(correctTransfer).toHaveBeenCalledWith('tx-1', {
            version: 2,
            fromAccountId: 'acc-from',
            toAccountId: 'acc-to',
            amount: '15.00',
            currency: 'USD',
            transactionDate: '2026-01-01',
            description: undefined,
        });
    });
});
