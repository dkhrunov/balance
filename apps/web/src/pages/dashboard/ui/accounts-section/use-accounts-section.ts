import { useState } from 'react';
import { Account } from '@balance/dto/accounts';
import { useAccounts } from '../../../../entities/account';
import { LoadState } from '../../../../shared/lib/load-state';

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
    readonly openDelete: (account: Account) => void;
    readonly openReorder: () => void;
    readonly closeForm: () => void;
    readonly closeDelete: () => void;
    readonly closeReorder: () => void;
};

/**
 * Accounts strip UI state: which modal is open, and saving the preferred order.
 * Catalog writes go through {@link useAccounts}. Which account is selected is owned by the dashboard page.
 */
export function useAccountsSection(): UseAccountsSectionResult {
    const { accounts, loadState, loadError, reloadAccounts } = useAccounts();

    const [formOpen, setFormOpen] = useState(false);
    const [reorderOpen, setReorderOpen] = useState(false);
    const [editing, setEditing] = useState<Account | null>(null);
    const [deleting, setDeleting] = useState<Account | null>(null);

    const showSkeleton = loadState === 'loading';

    const reload = () => reloadAccounts();

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (account: Account) => {
        setEditing(account);
        setFormOpen(true);
    };

    const openDelete = (account: Account) => setDeleting(account);

    const openReorder = () => setReorderOpen(true);

    const closeForm = () => setFormOpen(false);

    const closeDelete = () => setDeleting(null);

    const closeReorder = () => setReorderOpen(false);

    return {
        accounts,
        loadState: loadState,
        loadError: loadError,
        showSkeleton,
        formOpen,
        reorderOpen,
        editing,
        deleting,
        reload,
        openCreate,
        openEdit,
        openDelete,
        openReorder,
        closeForm,
        closeDelete,
        closeReorder,
    };
}
