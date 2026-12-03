import { useState } from 'react';
import { Account } from '@balance/dto/accounts';
import { useAccounts } from '../../../../entities/account';
import { LoadState } from '../../../../shared/lib/load-state';
import { usePreferences } from '../../../../shared/preferences';

export type UseAccountsSectionArgs = {
    readonly onSelectAccountId: (accountId: Account['id'] | null) => void;
};

export type UseAccountsSectionResult = {
    readonly accounts: readonly Account[];
    readonly loadState: LoadState;
    readonly loadError: string | null;
    readonly showSkeleton: boolean;
    readonly formOpen: boolean;
    readonly reorderOpen: boolean;
    readonly editing: Account | null;
    readonly deleting: Account | null;
    readonly reload: () => Promise<void>;
    readonly openCreate: () => void;
    readonly openEdit: (account: Account) => void;
    readonly openReorder: () => void;
    readonly closeForm: () => void;
    readonly closeReorder: () => void;
    readonly closeDelete: () => void;
    readonly openDelete: (account: Account) => void;
    readonly applySaved: (saved: Account) => void;
    readonly applyDeleted: (deleted: Account) => void;
    readonly saveReorder: (orderedIds: readonly Account['id'][]) => Promise<void>;
};

/**
 * Accounts strip UI state: modals and reorder.
 * Which account is selected is owned by the dashboard page.
 */
export function useAccountsSection({ onSelectAccountId }: UseAccountsSectionArgs): UseAccountsSectionResult {
    const { accounts, loadState, loadError, reloadAccounts, upsertAccount, removeAccount } = useAccounts();
    const { setAccountOrder } = usePreferences();

    const [isReordering, setIsReordering] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [reorderOpen, setReorderOpen] = useState(false);
    const [editing, setEditing] = useState<Account | null>(null);
    const [deleting, setDeleting] = useState<Account | null>(null);

    const showSkeleton = loadState === 'loading' || isReordering;

    const applySaved = (saved: Account) => {
        upsertAccount(saved);
        onSelectAccountId(saved.id);
    };

    const applyDeleted = (deleted: Account) => {
        removeAccount(deleted.id);
    };

    const saveReorder = async (orderedIds: readonly Account['id'][]) => {
        setIsReordering(true);

        try {
            await setAccountOrder(orderedIds);
        } finally {
            setIsReordering(false);
        }
    };

    return {
        accounts,
        loadState: loadState,
        loadError: loadError,
        showSkeleton,
        formOpen,
        reorderOpen,
        editing,
        deleting,
        reload: reloadAccounts,
        openCreate: () => {
            setEditing(null);
            setFormOpen(true);
        },
        openEdit: (account) => {
            setEditing(account);
            setFormOpen(true);
        },
        openReorder: () => setReorderOpen(true),
        closeForm: () => {
            setFormOpen(false);
        },
        closeReorder: () => setReorderOpen(false),
        closeDelete: () => setDeleting(null),
        openDelete: setDeleting,
        applySaved,
        applyDeleted,
        saveReorder,
    };
}
