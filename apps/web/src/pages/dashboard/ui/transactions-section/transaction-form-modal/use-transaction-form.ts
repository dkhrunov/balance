import { useMemo, useState } from 'react';
import { Account } from '@balance/dto/accounts';
import { Category } from '@balance/dto/categories';
import { TRANSACTION_DESCRIPTION_MAX_LENGTH, IncomeExpenseType, Transaction } from '@balance/dto/transactions';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../../../../shared/api/api-error';
import { startOfDay, toISODate, toISOTimestamp } from '@balance/date';
import { useModalSession } from '../../../../../shared/lib/use-modal-session';
import { resolveTransactionDate } from '../../../model/transaction-date';
import { validateTransaction } from '../../../model/validate-transaction';
import { saveTransaction } from './save-transaction';

export type TransactionCategoryItem = {
    readonly id: Category['id'];
    readonly label: string;
    readonly icon: string;
};

export type UseTransactionFormArgs = {
    readonly open: boolean;
    /** Create type; ignored when `transaction` is set (edit uses transaction.type). */
    readonly type: IncomeExpenseType;
    readonly transaction: Transaction | null;
    readonly account: Account;
    readonly categories: readonly Category[];
    readonly onClose: () => void;
    readonly onSaved: () => void;
};

export type UseTransactionFormResult = {
    readonly type: IncomeExpenseType;
    readonly categoryId: Category['id'] | null;
    readonly categoryItems: TransactionCategoryItem[];
    readonly amount: string;
    /** Confirmed local calendar day (`YYYY-MM-DD`), or empty when the picker rejects the input. */
    readonly transactionDate: string;
    readonly isInvalidTransactionDate: boolean;
    readonly description: string;
    readonly error: string | null;
    readonly isSubmitting: boolean;
    readonly title: string;
    readonly setCategoryId: (id: Category['id'] | null) => void;
    readonly setAmount: (value: string) => void;
    /** Sets the selected local calendar day (`YYYY-MM-DD`), or clears it when the picker has no selection. */
    readonly setTransactionDate: (value: string) => void;
    readonly setDescription: (value: string) => void;
    readonly clearError: () => void;
    readonly submit: (event?: { preventDefault(): void }) => Promise<void>;
};

/**
 * Form state and submit for income/expense create and edit.
 */
export function useTransactionForm({
    open,
    type: createType,
    transaction,
    account,
    categories,
    onClose,
    onSaved,
}: UseTransactionFormArgs): UseTransactionFormResult {
    const { t } = useTranslation();
    const type = initialTransactionType(transaction, createType);
    const modalId = `${account.id}:${transaction?.id ?? type}`;
    const [categoryId, setCategoryId] = useState<Category['id'] | null>(() => transaction?.categoryId ?? null);
    const [amount, setAmount] = useState(() => transaction?.amount ?? '');
    const [transactionDate, setTransactionDate] = useState<string | null>(
        () => transaction?.transactionDate ?? toISOTimestamp(startOfDay(new Date())),
    );
    const [description, setDescription] = useState(() => transaction?.description ?? '');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isModalChanged = useModalSession(open, modalId);

    if (isModalChanged) {
        setCategoryId(transaction?.categoryId ?? null);
        setAmount(transaction?.amount ?? '');
        setTransactionDate(transaction?.transactionDate ?? toISOTimestamp(startOfDay(new Date())));
        setDescription(transaction?.description ?? '');
        setError(null);
        setIsSubmitting(false);
    }

    const categoryItems: TransactionCategoryItem[] = useMemo(
        () =>
            categories.map((category) => ({
                id: category.id,
                label: category.name,
                icon: category.icon,
            })),
        [categories],
    );
    const selectedCategoryId =
        categoryId !== null && categoryItems.some((item) => item.id === categoryId)
            ? categoryId
            : (categoryItems[0]?.id ?? null);

    const submit = async (event?: { preventDefault(): void }) => {
        event?.preventDefault();
        setError(null);

        if (transactionDate === null) {
            return;
        }

        const validated = validateTransaction({
            amount,
            currency: account.currency,
            transactionDate,
        });

        if (!validated.ok) {
            setError(t(validated.error));
            return;
        }

        if (!selectedCategoryId) {
            setError(t('transactions.validation.category'));
            return;
        }

        setIsSubmitting(true);

        try {
            await saveTransaction({
                existing: transaction,
                type,
                accountId: account.id,
                categoryId: selectedCategoryId,
                currency: account.currency,
                amount: validated.amount,
                transactionDate,
                description,
            });
            onSaved();
            onClose();
        } catch (reason) {
            setError(mapTransactionSaveError(reason, t));
        } finally {
            setIsSubmitting(false);
        }
    };

    const title = transaction ? t('transactions.editTitle') : t('transactions.createTitle');

    return {
        type,
        categoryId: selectedCategoryId,
        categoryItems,
        amount,
        transactionDate: transactionDate === null ? '' : toISODate(transactionDate),
        isInvalidTransactionDate: transactionDate === null,
        description,
        error,
        isSubmitting,
        title,
        setCategoryId,
        setAmount,
        setTransactionDate: (value: string) => {
            const date = resolveTransactionDate(value, new Date(), transaction?.transactionDate);

            setTransactionDate(date);
        },
        setDescription: (value: string) => {
            setDescription(value.slice(0, TRANSACTION_DESCRIPTION_MAX_LENGTH));
        },
        clearError: () => setError(null),
        submit,
    };
}

function initialTransactionType(transaction: Transaction | null, createType: IncomeExpenseType): IncomeExpenseType {
    if (!transaction) {
        return createType;
    }

    return transaction.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
}

function mapTransactionSaveError(reason: unknown, t: (key: string) => string): string {
    if (reason instanceof ApiError && reason.code === 'TRANSACTION_INSUFFICIENT_FUNDS') {
        return t('transactions.validation.insufficientFunds');
    }

    return t('transactions.saveError');
}
