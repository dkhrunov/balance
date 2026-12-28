/* eslint-disable ai-guard/no-floating-promise -- jest.fn() is thenable; mockClear() is synchronous */
import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { IGetAccountUseCase } from '../../../accounts';
import { TransactionModel } from '../models/transaction.model';
import { CreateTransferRecord, ITransactionsRepository } from '../ports/outbound/transactions.repository';
import { CreateTransferUseCase } from './create-transfer.use-case';

const NOW = new Date('2026-12-13T21:30:00.000Z');

function account(id: string) {
    return {
        id,
        name: id,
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
    };
}

function leg(type: 'TRANSFER_OUT' | 'TRANSFER_IN', accountId: string, transactionDate: string): TransactionModel {
    return {
        id: type === 'TRANSFER_OUT' ? 'tx-out' : 'tx-in',
        type,
        accountId,
        categoryId: null,
        transferGroupId: 'grp-1',
        amount: '10.00',
        currency: 'RUB',
        transactionDate,
        description: '',
        version: 1,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        deletedBy: null,
        createdAt: NOW.toISOString(),
        updatedAt: NOW,
        deletedAt: null,
    };
}

describe('CreateTransferUseCase transaction date', () => {
    const createTransfer = jest.fn((input: CreateTransferRecord) =>
        Promise.resolve({
            transferGroupId: 'grp-1',
            out: leg('TRANSFER_OUT', input.fromAccountId, input.transactionDate),
            in: leg('TRANSFER_IN', input.toAccountId, input.transactionDate),
        }),
    );
    const findAccountTransactions = jest.fn(() => Promise.resolve([]));
    const getAccount = jest.fn((id: string) => Promise.resolve(account(id)));
    function useCase(): CreateTransferUseCase {
        return new CreateTransferUseCase(
            { createTransfer, findAccountTransactions } as unknown as ITransactionsRepository,
            { execute: getAccount } as unknown as IGetAccountUseCase,
        );
    }

    beforeEach(() => {
        jest.useFakeTimers({ now: NOW });
        createTransfer.mockClear();
        findAccountTransactions.mockClear();
        getAccount.mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('rejects an instant more than 60 seconds ahead and does not write', async () => {
        const error = await useCase()
            .execute('user-1', {
                fromAccountId: 'acc-1',
                toAccountId: 'acc-2',
                amount: '10.00',
                currency: 'RUB',
                transactionDate: '2026-12-13T21:31:01.000Z',
            })
            .catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toMatchObject({
            code: TRANSACTION_ERROR_CODES.futureDate,
        });
        expect(createTransfer).not.toHaveBeenCalled();
        expect(getAccount).not.toHaveBeenCalled();
    });

    it('accepts an instant within 60 seconds of now', async () => {
        const created = await useCase().execute('user-1', {
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: '2026-12-13T21:30:00.000Z',
        });

        expect(created.out.transactionDate).toBe('2026-12-13T21:30:00.000Z');
        expect(created.in.transactionDate).toBe('2026-12-13T21:30:00.000Z');
        expect(createTransfer).toHaveBeenCalledTimes(1);
    });

    it('accepts a past instant', async () => {
        const created = await useCase().execute('user-1', {
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: '2026-01-01T00:00:00.000Z',
        });

        expect(created.in.transactionDate).toBe('2026-01-01T00:00:00.000Z');
        expect(createTransfer).toHaveBeenCalledTimes(1);
    });
});
