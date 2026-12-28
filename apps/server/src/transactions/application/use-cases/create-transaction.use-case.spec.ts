/* eslint-disable ai-guard/no-floating-promise -- jest.fn() is thenable; mockClear() and mockResolvedValueOnce() are synchronous */
import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { IGetAccountUseCase } from '../../../accounts';
import { IGetCategoryUseCase } from '../../../categories';
import { TransactionModel } from '../models/transaction.model';
import { CreateTransactionRecord, ITransactionsRepository } from '../ports/outbound/transactions.repository';
import { CreateTransactionUseCase } from './create-transaction.use-case';

const NOW = new Date('2026-12-13T21:30:00.000Z');

function stored(input: CreateTransactionRecord): TransactionModel {
    return {
        id: 'tx-1',
        type: input.type,
        accountId: input.accountId,
        categoryId: input.categoryId,
        transferGroupId: null,
        amount: input.amount,
        currency: input.currency,
        transactionDate: input.transactionDate,
        description: input.description,
        version: 1,
        createdBy: input.actorUserId,
        updatedBy: input.actorUserId,
        deletedBy: null,
        createdAt: NOW.toISOString(),
        updatedAt: NOW,
        deletedAt: null,
    };
}

describe('CreateTransactionUseCase transaction date', () => {
    const createTransaction = jest.fn((input: CreateTransactionRecord) => Promise.resolve(stored(input)));
    const findAccountTransactions = jest.fn(() => Promise.resolve([]));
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
            type: 'INCOME' as 'INCOME' | 'EXPENSE',
            name: 'Salary',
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
    function useCase(): CreateTransactionUseCase {
        return new CreateTransactionUseCase(
            { createTransaction, findAccountTransactions } as unknown as ITransactionsRepository,
            { execute: getAccount } as unknown as IGetAccountUseCase,
            { execute: getCategory } as unknown as IGetCategoryUseCase,
        );
    }

    beforeEach(() => {
        jest.useFakeTimers({ now: NOW });
        createTransaction.mockClear();
        findAccountTransactions.mockClear();
        getAccount.mockClear();
        getCategory.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('rejects an instant more than 60 seconds ahead for income and does not write', async () => {
        const error = await useCase()
            .execute('user-1', {
                type: 'INCOME',
                accountId: 'acc-1',
                categoryId: 'cat-1',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-13T21:31:01.000Z',
            })
            .catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toMatchObject({
            code: TRANSACTION_ERROR_CODES.futureDate,
        });
        expect(createTransaction).not.toHaveBeenCalled();
        expect(getAccount).not.toHaveBeenCalled();
    });

    it('rejects a calendar day and does not write', async () => {
        const error = await useCase()
            .execute('user-1', {
                type: 'INCOME',
                accountId: 'acc-1',
                categoryId: 'cat-1',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-13',
            })
            .catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toMatchObject({
            code: TRANSACTION_ERROR_CODES.validationFailed,
        });
        expect(createTransaction).not.toHaveBeenCalled();
    });

    it('rejects an instant more than 60 seconds ahead for an expense and does not write', async () => {
        await expect(
            useCase().execute('user-1', {
                type: 'EXPENSE',
                accountId: 'acc-1',
                categoryId: 'cat-1',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-13T21:31:01.000Z',
            }),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(createTransaction).not.toHaveBeenCalled();
        expect(findAccountTransactions).not.toHaveBeenCalled();
    });

    it('accepts an instant within 60 seconds of now', async () => {
        const created = await useCase().execute('user-1', {
            type: 'INCOME',
            accountId: 'acc-1',
            categoryId: 'cat-1',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: '2026-12-13T21:31:00.000Z',
        });

        expect(created.transactionDate).toBe('2026-12-13T21:31:00.000Z');
        expect(createTransaction).toHaveBeenCalledTimes(1);
    });

    it('accepts a past instant', async () => {
        getCategory.mockResolvedValueOnce({
            id: 'cat-1',
            type: 'EXPENSE',
            name: 'Food',
            icon: 'Wallet',
            version: 1,
            createdBy: 'user-1',
            updatedBy: 'user-1',
            deletedBy: null,
            createdAt: NOW,
            updatedAt: NOW,
            deletedAt: null,
        });

        const created = await useCase().execute('user-1', {
            type: 'EXPENSE',
            accountId: 'acc-1',
            categoryId: 'cat-1',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: '2026-12-01T00:00:00.000Z',
        });

        expect(created.transactionDate).toBe('2026-12-01T00:00:00.000Z');
        expect(createTransaction).toHaveBeenCalledTimes(1);
    });
});
