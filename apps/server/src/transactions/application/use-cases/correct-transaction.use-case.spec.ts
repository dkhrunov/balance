/* eslint-disable ai-guard/no-floating-promise -- jest.fn() is thenable; mockClear() is synchronous */
import { BadRequestException, ConflictException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { IGetAccountUseCase } from '../../../accounts';
import { IGetCategoryUseCase } from '../../../categories';
import { TransactionModel } from '../models/transaction.model';
import {
    ITransactionsRepository,
    CorrectTransactionRecord,
    CorrectTransactionResult,
} from '../ports/outbound/transactions.repository';
import { CorrectTransactionUseCase } from './correct-transaction.use-case';

const NOW = new Date('2026-12-01T00:00:00.000Z');

function model(overrides: Partial<TransactionModel> = {}): TransactionModel {
    return {
        id: 'tx-1',
        type: 'EXPENSE',
        accountId: 'acc-1',
        categoryId: 'cat-1',
        transferGroupId: null,
        amount: '50.00',
        currency: 'RUB',
        transactionDate: '2026-12-01T00:00:00.000Z',
        description: '',
        version: 3,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        deletedBy: null,
        createdAt: NOW.toISOString(),
        updatedAt: NOW,
        deletedAt: null,
        ...overrides,
    };
}

describe('CorrectTransactionUseCase', () => {
    const findActiveById = jest.fn(() => Promise.resolve(model()));
    const findAccountTransactions = jest.fn(() =>
        Promise.resolve([{ type: 'EXPENSE' as const, amount: '50.00', currency: 'RUB' }]),
    );
    const correctTransaction = jest.fn(
        (input: CorrectTransactionRecord): Promise<CorrectTransactionResult> =>
            Promise.resolve({
                kind: 'ok',
                deleted: model({ deletedAt: NOW, deletedBy: 'user-1' }),
                created: model({ id: 'tx-2', amount: input.amount, version: 1, transactionDate: input.transactionDate }),
            }),
    );
    const getAccount = jest.fn(() =>
        Promise.resolve({
            id: 'acc-1',
            name: 'Cash',
            icon: 'Wallet',
            currency: 'RUB',
            initialBalance: '100.00',
            version: 1,
            createdBy: 'user-1',
            updatedBy: 'user-1',
            deletedBy: null,
            createdAt: NOW,
            updatedAt: NOW,
            deletedAt: null,
        }),
    );
    const getCategory = jest.fn(() =>
        Promise.resolve({
            id: 'cat-1',
            type: 'EXPENSE' as 'INCOME' | 'EXPENSE',
            name: 'Food',
            icon: 'Wallet',
            version: 1,
            createdBy: 'user-1',
            updatedBy: 'user-1',
            deletedBy: null,
            createdAt: NOW,
            updatedAt: NOW,
            deletedAt: null,
        }),
    );
    function useCase(): CorrectTransactionUseCase {
        return new CorrectTransactionUseCase(
            {
                findActiveById,
                findAccountTransactions,
                correctTransaction,
            } as unknown as ITransactionsRepository,
            { execute: getAccount } as unknown as IGetAccountUseCase,
            { execute: getCategory } as unknown as IGetCategoryUseCase,
        );
    }

    const request = {
        version: 3,
        type: 'EXPENSE' as const,
        accountId: 'acc-1',
        categoryId: 'cat-1',
        amount: '80.00',
        currency: 'RUB',
        transactionDate: '2026-12-01T00:00:00.000Z',
    };

    beforeEach(() => {
        jest.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
        findActiveById.mockClear();
        findAccountTransactions.mockClear();
        correctTransaction.mockClear();
        getAccount.mockClear();
        getCategory.mockClear();
        findActiveById.mockImplementation(() => Promise.resolve(model()));
        correctTransaction.mockImplementation(
            (input: CorrectTransactionRecord): Promise<CorrectTransactionResult> =>
                Promise.resolve({
                    kind: 'ok',
                    deleted: model({ deletedAt: NOW, deletedBy: 'user-1' }),
                    created: model({
                        id: 'tx-2',
                        amount: input.amount,
                        version: 1,
                        transactionDate: input.transactionDate,
                    }),
                }),
        );
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('rejects a future date and does not replace', async () => {
        await expect(
            useCase().execute('user-1', 'tx-1', { ...request, transactionDate: '2026-12-14T12:01:01.000Z' }),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(correctTransaction).not.toHaveBeenCalled();
    });

    it('rejects an invalid amount and does not replace', async () => {
        await expect(useCase().execute('user-1', 'tx-1', { ...request, amount: '0' })).rejects.toBeInstanceOf(
            BadRequestException,
        );

        expect(correctTransaction).not.toHaveBeenCalled();
    });

    it('rejects an expense the restored balance cannot cover and does not replace', async () => {
        await expect(useCase().execute('user-1', 'tx-1', { ...request, amount: '120.00' })).rejects.toMatchObject({
            response: { code: TRANSACTION_ERROR_CODES.insufficientFunds },
        });

        expect(correctTransaction).not.toHaveBeenCalled();
    });

    it('allows a larger expense when the replaced amount is still available', async () => {
        const result = await useCase().execute('user-1', 'tx-1', request);

        expect(correctTransaction).toHaveBeenCalledTimes(1);
        expect(result.deleted.id).toBe('tx-1');
        expect(result.created.id).toBe('tx-2');
        expect(result.created.amount).toBe('80.00');
    });

    it('rolls a version conflict back to the caller without a created row', async () => {
        correctTransaction.mockImplementation(() =>
            Promise.resolve({ kind: 'version_conflict' } as CorrectTransactionResult),
        );

        await expect(useCase().execute('user-1', 'tx-1', request)).rejects.toBeInstanceOf(ConflictException);
    });
});
