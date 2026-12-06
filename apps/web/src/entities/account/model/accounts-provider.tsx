import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    ReactNode,
} from 'react';
import { Account, CreateAccountRequest, DeleteAccountRequest, UpdateAccountRequest } from '@balance/dto/accounts';
import { useTranslation } from 'react-i18next';
import { AccountsApi } from '../../../shared/api';
import { useAuth } from '../../../shared/auth';
import { LoadState } from '../../../shared/lib/load-state';
import { usePreferences } from '../../../shared/preferences';
import { sortAccountsByPreference } from './sort-accounts-by-preference';

/**
 * Shared in-memory accounts catalog for the authenticated session.
 * `accounts` is the catalog in the user's preferred order.
 */
export interface IAccounts {
    readonly accounts: readonly Account[];
    readonly accountsMap: ReadonlyMap<Account['id'], Account>;
    readonly loadState: LoadState;
    readonly loadError: string | null;
    reloadAccounts: () => Promise<void>;
    createAccount: (request: CreateAccountRequest) => Promise<Account>;
    updateAccount: (accountId: Account['id'], request: UpdateAccountRequest) => Promise<Account>;
    deleteAccount: (accountId: Account['id'], request: DeleteAccountRequest) => Promise<Account>;
    reorderAccounts: (accountIds: Account['id'][]) => Promise<void>;
}

const AccountsContext = createContext<IAccounts | null>(null);

const EMPTY: readonly Account[] = [];

const EMPTY_MAP: ReadonlyMap<Account['id'], Account> = new Map();

/**
 * Loads and owns the space accounts list while the user is authenticated.
 * The stored list stays in API order. The context value is sorted by `accountOrder`.
 */
export function AccountsProvider({ children }: { children: ReactNode }) {
    const { t } = useTranslation();
    const { status: authStatus } = useAuth();
    const { accountOrder, setAccountOrder } = usePreferences();
    const [accounts, setAccounts] = useState<readonly Account[]>(EMPTY);
    const [loadState, setLoadState] = useState<LoadState>('idle');
    const [loadError, setLoadError] = useState<string | null>(null);
    // Keep `t` out of the fetch effect deps — locale apply after preferences would refetch.
    const tRef = useRef(t);
    tRef.current = t;

    useEffect(() => {
        if (authStatus !== 'authenticated') {
            setAccounts(EMPTY);
            setLoadState('idle');
            setLoadError(null);
            return;
        }

        let cancelled = false;

        setLoadState('loading');
        setLoadError(null);

        AccountsApi.queryAccounts()
            .then((response) => {
                if (!cancelled) {
                    setAccounts(response.items);
                    setLoadState('ready');
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setAccounts(EMPTY);
                    setLoadState('error');
                    setLoadError(tRef.current('accounts.loadError'));
                }
            });

        return () => {
            cancelled = true;
        };
    }, [authStatus]);

    const reloadAccounts = useCallback(async () => {
        if (authStatus !== 'authenticated') {
            setAccounts(EMPTY);
            setLoadState('idle');
            setLoadError(null);
            return;
        }

        setLoadState('loading');
        setLoadError(null);

        try {
            const response = await AccountsApi.queryAccounts();
            setAccounts(response.items);
            setLoadState('ready');
        } catch {
            setAccounts(EMPTY);
            setLoadState('error');
            setLoadError(tRef.current('accounts.loadError'));
        }
    }, [authStatus]);

    const upsertAccount = useCallback((account: Account) => {
        setAccounts((current) => {
            const index = current.findIndex((item) => item.id === account.id);

            if (index === -1) {
                return [...current, account];
            }

            return current.map((item) => (item.id === account.id ? account : item));
        });
    }, []);

    const removeAccount = useCallback((accountId: Account['id']) => {
        setAccounts((current) => current.filter((account) => account.id !== accountId));
    }, []);

    const createAccount = useCallback(
        async (request: CreateAccountRequest): Promise<Account> => {
            const created = await AccountsApi.createAccount(request);
            upsertAccount(created);
            return created;
        },
        [upsertAccount],
    );

    const updateAccount = useCallback(
        async (accountId: Account['id'], request: UpdateAccountRequest): Promise<Account> => {
            const updated = await AccountsApi.updateAccount(accountId, request);
            upsertAccount(updated);
            return updated;
        },
        [upsertAccount],
    );

    const deleteAccount = useCallback(
        async (accountId: Account['id'], request: DeleteAccountRequest): Promise<Account> => {
            const deleted = await AccountsApi.deleteAccount(accountId, request);
            removeAccount(deleted.id);
            return deleted;
        },
        [removeAccount],
    );

    const reorderAccounts = useCallback((accountIds: Account['id'][]) => {
        return setAccountOrder(accountIds);
    }, [setAccountOrder]);

    const sortedAccounts = useMemo(
        () => sortAccountsByPreference(accounts, accountOrder),
        [accounts, accountOrder],
    );

    const accountsMap = useMemo(
        () => accounts.length === 0 ? EMPTY_MAP : new Map(accounts.map((account) => [account.id, account])),
        [accounts],
    );

    const value = useMemo(
        (): IAccounts => ({
            accounts: sortedAccounts,
            accountsMap,
            loadState,
            loadError,
            reloadAccounts,
            createAccount,
            updateAccount,
            deleteAccount,
            reorderAccounts,
        }),
        [sortedAccounts, accountsMap, loadState, loadError, reloadAccounts, createAccount, updateAccount, deleteAccount, reorderAccounts],
    );

    return <AccountsContext.Provider value={value}>{children}</AccountsContext.Provider>;
}

/** Returns the shared accounts catalog. Requires {@link AccountsProvider}. */
export function useAccounts(): IAccounts {
    const context = useContext(AccountsContext);

    if (!context) {
        throw new Error('useAccounts must be used within AccountsProvider');
    }

    return context;
}
