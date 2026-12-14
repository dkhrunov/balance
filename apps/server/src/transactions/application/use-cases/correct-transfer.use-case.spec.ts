/* eslint-disable ai-guard/no-floating-promise -- jest.fn() is thenable; mockClear() is synchronous */
import { BadRequestException, ConflictException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { IGetAccountUseCase } from '../../../accounts';
import { IAppClock } from '../../../time';
import { TransactionModel } from '../models/transaction.model';
import {
    ITransactionsRepository,
    CorrectTransferRecord,
    CorrectTransferResult,
} from '../ports/outbound/transactions.repository';
import { CorrectTransferUseCase } from './correct-transfer.use-case';

const NOW = new Date('2026-12-01T00:00:00.000Z');

function leg(type: 'TRANSFER_OUT' | 'TRANSFER_IN', accountId: string): TransactionModel {
    return {
        id: type === 'TRANSFER_OUT' ? 'tx-out' : 'tx-in',
        type,
        accountId,
        categoryId: null,
        transferGroupId: 'grp-1',
        amount: '40.00',
        currency: 'RUB',
        transactionDate: '2026-12-01',
        description: '',
        version: 2,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        deletedBy: null,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
    };
}

function account(id: string, initialBalance: string) {
    return {
        id,
        name: id,
        icon: 'Wallet',
        currency: 'RUB',
        initialBalance,
        version: 1,
        createdBy: 'user-1',
        updatedBy: 'user-1',
        deletedBy: null,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
    };
}

describe('CorrectTransferUseCase', () => {
    const findActiveById = jest.fn(() => Promise.resolve(leg('TRANSFER_OUT', 'acc-1')));
    const findTransferLegs = jest.fn(() =>
        Promise.resolve([leg('TRANSFER_OUT', 'acc-1'), leg('TRANSFER_IN', 'acc-2')]),
    );
    const findAccountTransactions = jest.fn((accountId: string) =>
        Promise.resolve(
            accountId === 'acc-1' ? [{ type: 'TRANSFER_OUT' as const, amount: '40.00', currency: 'RUB' }] : [],
        ),
    );
    const correctTransfer = jest.fn(
        (input: CorrectTransferRecord): Promise<CorrectTransferResult> =>
            Promise.resolve({
                kind: 'ok',
                deletedOut: { ...leg('TRANSFER_OUT', 'acc-1'), deletedAt: NOW, deletedBy: 'user-1' },
                deletedIn: { ...leg('TRANSFER_IN', 'acc-2'), deletedAt: NOW, deletedBy: 'user-1' },
                created: {
                    transferGroupId: 'grp-2',
                    out: { ...leg('TRANSFER_OUT', input.fromAccountId), id: 'tx-out-2', amount: input.amount },
                    in: { ...leg('TRANSFER_IN', input.toAccountId), id: 'tx-in-2', amount: input.amount },
                },
            }),
    );
    const getAccount = jest.fn((id: string) => Promise.resolve(account(id, id === 'acc-1' ? '50.00' : '100.00')));
    const clock: IAppClock = { today: () => '2026-12-14' };

    function useCase(): CorrectTransferUseCase {
        return new CorrectTransferUseCase(
            {
                findActiveById,
                findTransferLegs,
                findAccountTransactions,
                correctTransfer,
            } as unknown as ITransactionsRepository,
            { execute: getAccount } as unknown as IGetAccountUseCase,
            clock,
        );
    }

    const request = {
        version: 2,
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: '50.00',
        currency: 'RUB',
        transactionDate: '2026-12-01',
    };

    beforeEach(() => {
        correctTransfer.mockClear();
        findActiveById.mockClear();
    });

    it('rejects a future date and does not replace', async () => {
        await expect(
            useCase().execute('user-1', 'tx-out', { ...request, transactionDate: '2026-12-15' }),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(correctTransfer).not.toHaveBeenCalled();
    });

    it('rejects a transfer the restored balance cannot cover and does not replace', async () => {
        await expect(useCase().execute('user-1', 'tx-out', { ...request, amount: '80.00' })).rejects.toMatchObject({
            response: { code: TRANSACTION_ERROR_CODES.insufficientFunds },
        });

        expect(correctTransfer).not.toHaveBeenCalled();
    });

    it('replaces both legs when the old outflow covers the larger amount', async () => {
        const result = await useCase().execute('user-1', 'tx-out', request);

        expect(correctTransfer).toHaveBeenCalledTimes(1);
        expect(result.deletedOut.id).toBe('tx-out');
        expect(result.deletedIn.id).toBe('tx-in');
        expect(result.out.amount).toBe('50.00');
        expect(result.in.amount).toBe('50.00');
    });

    it('returns a version conflict from the rolled-back write', async () => {
        correctTransfer.mockImplementationOnce(() =>
            Promise.resolve({ kind: 'version_conflict' } as CorrectTransferResult),
        );

        await expect(useCase().execute('user-1', 'tx-out', request)).rejects.toBeInstanceOf(ConflictException);
    });
});
