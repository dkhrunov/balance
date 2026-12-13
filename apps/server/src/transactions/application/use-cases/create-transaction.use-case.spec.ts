/* eslint-disable ai-guard/no-floating-promise -- jest.fn() is thenable; mockClear() and mockResolvedValueOnce() are synchronous */
import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { IGetAccountUseCase } from '../../../accounts';
import { IGetCategoryUseCase } from '../../../categories';
import { IAppClock } from '../../../time';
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
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
    };
}

describe('CreateTransactionUseCase transaction date', () => {
    const create = jest.fn((input: CreateTransactionRecord) => Promise.resolve(stored(input)));
    const findTransactionsForAccount = jest.fn(() => Promise.resolve([]));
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
    const clock: IAppClock = { today: () => '2026-12-14' };

    function useCase(): CreateTransactionUseCase {
        return new CreateTransactionUseCase(
            { create, findTransactionsForAccount } as unknown as ITransactionsRepository,
            { execute: getAccount } as unknown as IGetAccountUseCase,
            { execute: getCategory } as unknown as IGetCategoryUseCase,
            clock,
        );
    }

    beforeEach(() => {
        create.mockClear();
        findTransactionsForAccount.mockClear();
        getAccount.mockClear();
        getCategory.mockClear();
    });

    it('rejects a date after today for income and does not write', async () => {
        const error = await useCase()
            .execute('user-1', {
                type: 'INCOME',
                accountId: 'acc-1',
                categoryId: 'cat-1',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-15',
            })
            .catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toMatchObject({
            code: TRANSACTION_ERROR_CODES.futureDate,
        });
        expect(create).not.toHaveBeenCalled();
        expect(getAccount).not.toHaveBeenCalled();
    });

    it('rejects a date after today for an expense and does not write', async () => {
        await expect(
            useCase().execute('user-1', {
                type: 'EXPENSE',
                accountId: 'acc-1',
                categoryId: 'cat-1',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-15',
            }),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(create).not.toHaveBeenCalled();
        expect(findTransactionsForAccount).not.toHaveBeenCalled();
    });

    it('accepts today', async () => {
        const created = await useCase().execute('user-1', {
            type: 'INCOME',
            accountId: 'acc-1',
            categoryId: 'cat-1',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: '2026-12-14',
        });

        expect(created.transactionDate).toBe('2026-12-14');
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('accepts a past date', async () => {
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
            transactionDate: '2026-12-01',
        });

        expect(created.transactionDate).toBe('2026-12-01');
        expect(create).toHaveBeenCalledTimes(1);
    });
});
