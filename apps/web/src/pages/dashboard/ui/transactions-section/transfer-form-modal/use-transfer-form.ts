import { useMemo, useState } from 'react';
import { Account } from '@balance/dto/accounts';
import { TRANSACTION_DESCRIPTION_MAX_LENGTH, Transaction, TransferType } from '@balance/dto/transactions';
import { useTranslation } from 'react-i18next';
import { useAccounts } from '../../../../../entities/account';
import { ApiError } from '../../../../../shared/api/api-error';
import { startOfDay, toISODate, toISOTimestamp } from '@balance/date';
import { useModalSession } from '../../../../../shared/lib/use-modal-session';
import { resolveTransactionDate } from '../../../model/transaction-date';
import { validateTransaction } from '../../../model/validate-transaction';
import { saveTransfer } from './save-transfer';

export type TransferAccountItem = {
    readonly id: Account['id'];
    readonly label: string;
    readonly icon: string;
};

export type UseTransferFormArgs = {
    readonly open: boolean;
    readonly transaction: Transaction | null;
    readonly account: Account;
    readonly onClose: () => void;
    readonly onSaved: () => void;
};

export type UseTransferFormResult = {
    readonly type: TransferType;
    readonly otherAccountId: Account['id'] | null;
    readonly transferTargets: TransferAccountItem[];
    readonly amount: string;
    /** Confirmed local calendar day (`YYYY-MM-DD`), or empty when the picker rejects the input. */
    readonly transactionDate: string;
    readonly isInvalidTransactionDate: boolean;
    readonly description: string;
    readonly error: string | null;
    readonly isSubmitting: boolean;
    readonly title: string;
    readonly setOtherAccountId: (id: Account['id'] | null) => void;
    readonly setAmount: (value: string) => void;
    /** Sets the selected local calendar day (`YYYY-MM-DD`), or clears it when the picker has no selection. */
    readonly setTransactionDate: (value: string) => void;
    readonly setDescription: (value: string) => void;
    readonly clearError: () => void;
    readonly submit: (event?: { preventDefault(): void }) => Promise<void>;
};

/**
 * Form state and submit for transfer create (always TRANSFER_OUT) and edit.
 */
export function useTransferForm({
    open,
    transaction,
    account,
    onClose,
    onSaved,
}: UseTransferFormArgs): UseTransferFormResult {
    const { t } = useTranslation();
    const { accounts } = useAccounts();
    const type: TransferType = transaction?.type === 'TRANSFER_IN' ? 'TRANSFER_IN' : 'TRANSFER_OUT';
    const modalId = `${account.id}:${transaction?.id ?? 'new'}`;
    const [pickedOtherAccountId, setOtherAccountId] = useState<Account['id'] | null>(null);
    const [amount, setAmount] = useState(() => transaction?.amount ?? '');
    const [transactionDate, setTransactionDate] = useState<string | null>(
        () => transaction?.transactionDate ?? toISOTimestamp(startOfDay(new Date())),
    );
    const [description, setDescription] = useState(() => transaction?.description ?? '');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isModalChanged = useModalSession(open, modalId);

    if (isModalChanged) {
        setOtherAccountId(null);
        setAmount(transaction?.amount ?? '');
        setTransactionDate(transaction?.transactionDate ?? toISOTimestamp(startOfDay(new Date())));
        setDescription(transaction?.description ?? '');
        setError(null);
        setIsSubmitting(false);
    }

    const transferTargets: TransferAccountItem[] = useMemo(
        () =>
            accounts
                .filter((item) => item.id !== account.id && item.currency === account.currency)
                .map((item) => ({ id: item.id, label: item.name, icon: item.icon })),
        [accounts, account.id, account.currency],
    );
    const otherAccountId = transferTargets.some((item) => item.id === pickedOtherAccountId)
        ? pickedOtherAccountId
        : (transferTargets[0]?.id ?? null);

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

        if (!otherAccountId) {
            setError(t('transactions.validation.transferTarget'));
            return;
        }

        setIsSubmitting(true);

        try {
            await saveTransfer({
                existing: transaction,
                type,
                accountId: account.id,
                otherAccountId: otherAccountId,
                currency: account.currency,
                amount: validated.amount,
                transactionDate,
                description,
            });
            onSaved();
            onClose();
        } catch (reason) {
            setError(mapTransferSaveError(reason, t));
        } finally {
            setIsSubmitting(false);
        }
    };

    const title = transaction ? t('transactions.editTitle') : t('transactions.createTitle');

    return {
        type,
        otherAccountId,
        transferTargets,
        amount,
        transactionDate: transactionDate === null ? '' : toISODate(transactionDate),
        isInvalidTransactionDate: transactionDate === null,
        description,
        error,
        isSubmitting,
        title,
        setOtherAccountId: setOtherAccountId,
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

function mapTransferSaveError(reason: unknown, t: (key: string) => string): string {
    if (reason instanceof ApiError && reason.code === 'TRANSACTION_INSUFFICIENT_FUNDS') {
        return t('transactions.validation.insufficientFunds');
    }

    return t('transactions.saveError');
}
