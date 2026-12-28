import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { Account } from '@balance/dto/accounts';
import { Category } from '@balance/dto/categories';
import { Transaction } from '@balance/dto/transactions';
import { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../../../shared/i18n';
import { ApiError } from '../../../../../shared/api/api-error';
import { toISODate } from '@balance/date';
import { TransactionFormModal } from './transaction-form-modal';
import { useTransactionForm } from './use-transaction-form';

const { saveTransaction } = vi.hoisted(() => ({
    saveTransaction: vi.fn(() => Promise.resolve()),
}));

vi.mock('./save-transaction', () => ({
    saveTransaction,
}));

vi.mock('../../../../../entities/currency', () => ({
    useCurrencies: () => ({ symbol: () => '₽' }),
}));

vi.mock('../../../../../entities/preferences', () => ({
    usePreferences: () => ({ locale: 'en' }),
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

const category: Category = {
    id: 'cat-1',
    type: 'EXPENSE',
    name: 'Food',
    icon: 'Wallet',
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
    saveTransaction.mockClear();
});

describe('TransactionFormModal date picker', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        { value: '', confirmation: 'blur' },
        { value: 'not-a-date', confirmation: 'Enter' },
        { value: '2020-02', confirmation: 'Enter' },
        { value: '2020-02-31', confirmation: 'blur' },
        { value: '2099-01-01', confirmation: 'blur' },
    ])('blocks saving after confirming "$value" with $confirmation', ({ value, confirmation }) => {
        render(
            <TransactionFormModal
                open
                type="EXPENSE"
                transaction={null}
                account={account}
                categories={[category]}
                onClose={() => undefined}
                onSaved={() => undefined}
            />,
            { wrapper },
        );
        const dateField = screen.getByLabelText('Date');
        const saveButton = screen.getByRole('button', { name: 'Create' });

        fireEvent.input(dateField, { target: { value } });
        if (value === '') {
            expect(saveButton).toBeDisabled();
        } else {
            expect(saveButton).toBeEnabled();
        }

        if (confirmation === 'Enter') {
            fireEvent.keyDown(dateField, { key: 'Enter', keyCode: 13 });
        } else {
            fireEvent.blur(dateField);
        }

        expect(saveButton).toBeDisabled();
        expect(screen.getByText('Choose a valid date.')).toBeVisible();
        expect(saveTransaction).not.toHaveBeenCalled();

        fireEvent.input(dateField, { target: { value: '2020-01-02' } });

        expect(saveButton).toBeEnabled();
    });

    it('blocks saving an impossible day when clicking Create with the calendar open', () => {
        vi.stubGlobal('ontouchstart', undefined);
        render(
            <TransactionFormModal
                open
                type="EXPENSE"
                transaction={null}
                account={account}
                categories={[category]}
                onClose={() => undefined}
                onSaved={() => undefined}
            />,
            { wrapper },
        );
        const dateField = screen.getByLabelText('Date');
        const createButton = screen.getByRole('button', { name: 'Create' });
        fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '10' } });

        act(() => dateField.focus());
        fireEvent.input(dateField, { target: { value: '2026-12-33' } });
        fireEvent.mouseDown(createButton);
        act(() => createButton.focus());

        expect(createButton).toBeDisabled();
        expect(screen.getByText('Choose a valid date.')).toBeVisible();
        fireEvent.click(createButton);
        expect(saveTransaction).not.toHaveBeenCalled();

        fireEvent.input(dateField, { target: { value: '2020-01-02' } });
        expect(createButton).toBeEnabled();
        expect(screen.queryByText('Choose a valid date.')).not.toBeInTheDocument();
    });

    it('does not clear a stored future day from the correction field', () => {
        const stored = '2099-01-01T08:09:10.000Z';
        const transaction: Transaction = {
            id: 'tx-1',
            type: 'EXPENSE',
            accountId: account.id,
            categoryId: category.id,
            transferGroupId: null,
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

        render(
            <TransactionFormModal
                open
                type="EXPENSE"
                transaction={transaction}
                account={account}
                categories={[category]}
                onClose={() => undefined}
                onSaved={() => undefined}
            />,
            { wrapper },
        );

        expect(screen.getByLabelText('Date')).toHaveValue(toISODate(stored));
    });
});

describe('useTransactionForm date', () => {
    it('sends local midnight when a past day is chosen', async () => {
        const { result } = renderHook(
            () =>
                useTransactionForm({
                    open: true,
                    type: 'EXPENSE',
                    transaction: null,
                    account,
                    categories: [category],
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        act(() => {
            result.current.setAmount('10.00');
            result.current.setTransactionDate('2020-01-02');
        });

        expect(result.current.transactionDate).toBe('2020-01-02');
        expect(result.current.isInvalidTransactionDate).toBe(false);
        await act(async () => {
            await result.current.submit();
        });
        expect(saveTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ transactionDate: new Date(2020, 0, 2).toISOString() }),
        );
    });

    it.each([
        { scenario: 'the date is left at its default', selectedDay: null },
        { scenario: 'today is chosen', selectedDay: '2026-12-22' },
    ])('sends local midnight when $scenario', async ({ selectedDay }) => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 22, 15, 4, 5, 6));

        const { result } = renderHook(
            () =>
                useTransactionForm({
                    open: true,
                    type: 'EXPENSE',
                    transaction: null,
                    account,
                    categories: [category],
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
        await act(async () => {
            await result.current.submit();
        });
        expect(saveTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ transactionDate: new Date(2026, 11, 22).toISOString() }),
        );
    });

    it('marks a future or unreadable date and does not submit', async () => {
        const { result } = renderHook(
            () =>
                useTransactionForm({
                    open: true,
                    type: 'EXPENSE',
                    transaction: null,
                    account,
                    categories: [category],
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

        expect(saveTransaction).not.toHaveBeenCalled();

        act(() => {
            result.current.setTransactionDate('not-a-date');
        });

        expect(result.current.isInvalidTransactionDate).toBe(true);
    });

    it('keeps the stored instant on correction when the day did not change', async () => {
        const stored = '2026-09-01T08:09:10.000Z';
        const transaction: Transaction = {
            id: 'tx-1',
            type: 'EXPENSE',
            accountId: 'acc-1',
            categoryId: 'cat-1',
            transferGroupId: null,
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
                useTransactionForm({
                    open: true,
                    type: 'EXPENSE',
                    transaction,
                    account,
                    categories: [category],
                    onClose: () => undefined,
                    onSaved: () => undefined,
                }),
            { wrapper },
        );

        expect(result.current.transactionDate).toBe(toISODate(stored));

        await act(async () => {
            await result.current.submit();
        });

        expect(saveTransaction).toHaveBeenCalledWith(expect.objectContaining({ transactionDate: stored }));
    });

    it('shows a server date refusal as the same save error as any other failed save', async () => {
        saveTransaction.mockRejectedValueOnce(new ApiError(400, 'TRANSACTION_FUTURE_DATE', 'future'));

        const { result } = renderHook(
            () =>
                useTransactionForm({
                    open: true,
                    type: 'EXPENSE',
                    transaction: null,
                    account,
                    categories: [category],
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
