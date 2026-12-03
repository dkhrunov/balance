import { useMemo, useState } from 'react';
import { Account, ACCOUNT_NAME_MAX_LENGTH, DEFAULT_ACCOUNT_ICON } from '@balance/dto/accounts';
import { Money, MoneyValidationError } from '@balance/domain/money';
import { useTranslation } from 'react-i18next';
import { currencyNameWithSymbol, useCurrencies } from '../../../../../entities/currency';
import { AccountsApi } from '../../../../../shared/api';
import { ApiError } from '../../../../../shared/api/api-error';
import { useAuth } from '../../../../../shared/auth';
import { usePreferences } from '../../../../../shared/preferences';
import { IconName, coerceIconName } from '../../../../../shared/ui/icon';

export type AccountCurrencyItem = {
    readonly id: string;
    readonly label: string;
};

export type UseAccountFormArgs = {
    readonly open: boolean;
    readonly account: Account | null;
    readonly onClose: () => void;
    readonly onSaved: (account: Account) => void;
};

export type UseAccountFormResult = {
    readonly isEdit: boolean;
    readonly name: string;
    readonly icon: IconName;
    readonly currency: string;
    readonly initialBalance: string;
    readonly currencyItems: AccountCurrencyItem[];
    readonly currencyUnavailable: boolean;
    readonly error: string | null;
    readonly isSubmitting: boolean;
    readonly setName: (value: string) => void;
    readonly setIcon: (value: IconName) => void;
    readonly setCurrency: (value: string) => void;
    readonly setInitialBalance: (value: string) => void;
    readonly clearError: () => void;
    readonly submit: (event?: { preventDefault(): void }) => Promise<void>;
};

/**
 * Create/edit account form state and submit.
 */
export function useAccountForm({
    open,
    account,
    onClose,
    onSaved,
}: UseAccountFormArgs): UseAccountFormResult {
    const { t } = useTranslation();
    const { locale } = usePreferences();
    const { user } = useAuth();
    const currencies = useCurrencies();
    const modalId = account?.id ?? 'new';

    const [seen, setSeen] = useState({ open, modalId });
    const [name, setName] = useState(() => account?.name ?? '');
    const [icon, setIcon] = useState<IconName>(() => coerceIconName(account?.icon ?? DEFAULT_ACCOUNT_ICON));
    const [pickedCurrency, setPickedCurrency] = useState<string | null>(() =>
        account ? account.currency : null,
    );
    const [initialBalance, setInitialBalance] = useState(() => account?.initialBalance ?? '0');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (open && (seen.open !== open || seen.modalId !== modalId)) {
        setSeen({ open, modalId });
        setName(account?.name ?? '');
        setIcon(coerceIconName(account?.icon ?? DEFAULT_ACCOUNT_ICON));
        setPickedCurrency(account ? account.currency : null);
        setInitialBalance(account?.initialBalance ?? '0');
        setError(null);
        setIsSubmitting(false);
    } else if (!open && seen.open) {
        setSeen({ open, modalId });
    }

    const isEdit = account !== null;
    const preferredCode = user?.defaultCurrencyCode;
    const preferredCurrency =
        pickedCurrency === null && preferredCode && currencies.items.some((item) => item.key === preferredCode)
            ? preferredCode
            : null;
    const currencyCode = pickedCurrency ?? preferredCurrency ?? '';

    const currencyItems: AccountCurrencyItem[] = useMemo(
        () =>
            currencies.items.map((item) => ({
                id: item.key,
                label: currencyNameWithSymbol(item, locale),
            })),
        [currencies.items, locale],
    );

    const currencyUnavailable = currencies.loadState === 'error' && currencies.items.length === 0;

    const submit = async (event?: { preventDefault(): void }) => {
        event?.preventDefault();
        setError(null);

        const trimmedName = name.trim();

        if (trimmedName.length < 1 || trimmedName.length > ACCOUNT_NAME_MAX_LENGTH) {
            setError(t('accounts.validation.name'));
            return;
        }

        if (!isEdit && !currencies.items.some((item) => item.key === currencyCode)) {
            setError(t('accounts.validation.currency'));
            return;
        }

        setIsSubmitting(true);

        try {
            const saved = await saveAccount({
                isEdit,
                account,
                name: trimmedName,
                icon,
                currency: currencyCode,
                initialBalance,
            });

            onSaved(saved);
            onClose();
        } catch (reason) {
            if (reason instanceof MoneyValidationError) {
                setError(t('accounts.validation.balance'));
                return;
            }

            setError(mapAccountSaveError(reason, t));
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        isEdit,
        name,
        icon,
        currency: currencyCode,
        initialBalance,
        currencyItems,
        currencyUnavailable,
        error,
        isSubmitting,
        setName,
        setIcon,
        setCurrency: (value: string) => {
            if (currencies.items.some((item) => item.key === value)) {
                setPickedCurrency(value);
            }
        },
        setInitialBalance,
        clearError: () => setError(null),
        submit,
    };
}

function saveAccount(input: {
    readonly isEdit: boolean;
    readonly account: Account | null;
    readonly name: string;
    readonly icon: IconName;
    readonly currency: string;
    readonly initialBalance: string;
}): Promise<Account> {
    if (input.isEdit && input.account) {
        return AccountsApi.updateAccount(input.account.id, {
            name: input.name,
            icon: input.icon,
            version: input.account.version,
        });
    }

    return AccountsApi.createAccount({
        name: input.name,
        currency: input.currency,
        initialBalance: Money.create(input.currency, input.initialBalance || '0').amount,
        icon: input.icon,
    });
}

function mapAccountSaveError(reason: unknown, t: (key: string) => string): string {
    if (reason instanceof ApiError) {
        if (reason.code === 'ACCOUNT_VERSION_CONFLICT') {
            return t('accounts.versionConflict');
        }

        if (reason.status === 400) {
            return t('accounts.validation.generic');
        }
    }

    return t('accounts.saveError');
}
