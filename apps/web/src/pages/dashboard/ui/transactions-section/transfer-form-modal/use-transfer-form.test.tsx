import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { Account } from '@balance/dto/accounts';
import { Transaction } from '@balance/dto/transactions';
import { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../../../shared/i18n';
import { ApiError } from '../../../../../shared/api/api-error';
import { toISODate } from '@balance/date';
import { TransferFormModal } from './transfer-form-modal';
import { useTransferForm } from './use-transfer-form';

const { saveTransfer } = vi.hoisted(() => ({
    saveTransfer: vi.fn(() => Promise.resolve()),
}));

vi.mock('./save-transfer', () => ({
    saveTransfer,
}));

vi.mock('../../../../../entities/currency', () => ({
    useCurrencies: () => ({ symbol: () => '₽' }),
}));

vi.mock('../../../../../entities/preferences', () => ({
    usePreferences: () => ({ locale: 'en' }),
}));

vi.mock('../../../../../entities/account', () => ({
    useAccounts: () => ({
        accounts: [
            {
                id: 'acc-1',
                name: 'Cash',
                icon: 'Wallet',
                currency: 'RUB',
                initialBalance: '100.00',
                version: 1,
                createdBy: 'user-1',
                updatedBy: 'user-1',
                deletedBy: null,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
                deletedAt: null,
            },
            {
                id: 'acc-2',
                name: 'Bank',
                icon: 'Wallet',
                currency: 'RUB',
                initialBalance: '100.00',
                version: 1,
                createdBy: 'user-1',
                updatedBy: 'user-1',
                deletedBy: null,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
                deletedAt: null,
            },
        ],
    }),
}));

const account: Account = {
    id: 'acc-1',
    name: 'Cash',
    icon: 'Wallet',
    currency: 'RUB',
    initialBalance: '100.00',
    version: 1,
    createdBy: 'user-1',
    updatedBy: 'user-1',
    deletedBy: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
};

function wrapper({ children }: { children: ReactNode }) {
    return <I18nProvider>{children}</I18nProvider>;
}

beforeEach(() => {
    saveTransfer.mockClear();
});

describe('TransferFormModal date picker', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('marks an impossible day when clicking another field with the calendar open', () => {
        vi.stubGlobal('ontouchstart', undefined);
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        render(
            <TransferFormModal
                open
                transaction={null}
                account={account}
                onClose={() => undefined}
                onSaved={() => undefined}
            />,
            { wrapper },
        );
        const dateField = screen.getByLabelText('Date');
        const amountField = screen.getByLabelText('Amount');

        act(() => dateField.focus());
        fireEvent.input(dateField, { target: { value: '2026-12-33' } });
        fireEvent.mouseDown(amountField);
        act(() => amountField.focus());

        expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
        expect(screen.getByText('Choose a valid date.')).toBeVisible();
    });
});

describe('useTransferForm date', () => {
    it.each([
        { scenario: 'a past day is chosen', selectedDay: '2020-01-02', year: 2020, month: 0, day: 2 },
        { scenario: 'the date is left at its default', selectedDay: null, year: 2026, month: 11, day: 22 },
    ])('sends local midnight when $scenario', async ({ selectedDay, year, month, day }) => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 22, 15, 4, 5, 6));

        const { result } = renderHook(
            () =>
                useTransferForm({
                    open: true,
                    transaction: null,
                    account,
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        act(() => {
            result.current.setAmount('10.00');
            if (selectedDay !== null) {
                result.current.setTransactionDate(selectedDay);
            }
        });

        vi.useRealTimers();
        expect(result.current.transactionDate).toBe(selectedDay ?? '2026-12-22');
        expect(result.current.isInvalidTransactionDate).toBe(false);
        await act(async () => {
            await result.current.submit();
        });
        expect(saveTransfer).toHaveBeenCalledWith(
            expect.objectContaining({ transactionDate: new Date(year, month, day).toISOString() }),
        );
    });

    it('marks a future date and does not submit', async () => {
        const { result } = renderHook(
            () =>
                useTransferForm({
                    open: true,
                    transaction: null,
                    account,
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        act(() => {
            result.current.setAmount('10.00');
            result.current.setTransactionDate('2099-01-01');
        });

        expect(result.current.isInvalidTransactionDate).toBe(true);

        await act(async () => {
            await result.current.submit();
        });

        expect(saveTransfer).not.toHaveBeenCalled();
    });

    it('keeps the stored instant on correction when the day did not change', async () => {
        const stored = '2026-09-10T08:09:10.000Z';
        const transaction: Transaction = {
            id: 'tx-out',
            type: 'TRANSFER_OUT',
            accountId: 'acc-1',
            categoryId: null,
            transferGroupId: 'grp-1',
            amount: '10.00',
            currency: 'RUB',
            transactionDate: stored,
            description: '',
            version: 1,
            createdBy: 'user-1',
            updatedBy: 'user-1',
            deletedBy: null,
            createdAt: stored,
            updatedAt: stored,
            deletedAt: null,
        };

        const { result } = renderHook(
            () =>
                useTransferForm({
                    open: true,
                    transaction,
                    account,
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        expect(result.current.transactionDate).toBe(toISODate(stored));

        await act(async () => {
            await result.current.submit();
        });

        expect(saveTransfer).toHaveBeenCalledWith(expect.objectContaining({ transactionDate: stored }));
    });

    it('shows a server date refusal as the same save error as any other failed save', async () => {
        saveTransfer.mockRejectedValueOnce(new ApiError(400, 'TRANSACTION_FUTURE_DATE', 'future'));

        const { result } = renderHook(
            () =>
                useTransferForm({
                    open: true,
                    transaction: null,
                    account,
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        act(() => {
            result.current.setAmount('10.00');
        });

        await act(async () => {
            await result.current.submit();
        });

        expect(result.current.error).toBe('Unable to save the transaction. Check your connection and try again.');
    });
});
