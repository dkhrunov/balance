import { useCallback, useEffect, useRef, useState } from 'react';
import { Account } from '@balance/dto/accounts';
import { Transaction } from '@balance/dto/transactions';
import { LoadState } from '../../../shared/lib/load-state';
import { fetchAllTransactions } from '../../../shared/lib/transactions';

type UseAccountTransactionsResult = {
    readonly transactions: readonly Transaction[];
    readonly loadState: LoadState;
    readonly reload: () => Promise<void>;
};

/**
 * Loads all transactions for one account (full cursor walk).
 * Resets when `accountId` is null.
 */
export function useAccountTransactions(
    accountId: Account['id'] | null,
): UseAccountTransactionsResult {
    const [transactions, setTransactions] = useState<readonly Transaction[]>([]);
    const [loadState, setLoadState] = useState<LoadState>('idle');
    const accountIdRef = useRef(accountId);
    accountIdRef.current = accountId;

    const reload = useCallback(async () => {
        const requestedId = accountIdRef.current;

        if (!requestedId) {
            setTransactions([]);
            setLoadState('idle');
            return;
        }

        setLoadState('loading');

        try {
            const items = await fetchAllTransactions({ accountId: requestedId });

            if (accountIdRef.current !== requestedId) {
                return;
            }

            setTransactions(items);
            setLoadState('ready');
        } catch {
            if (accountIdRef.current !== requestedId) {
                return;
            }

            setTransactions([]);
            setLoadState('error');
        }
    }, []);

    useEffect(() => {
        if (!accountId) {
            setTransactions([]);
            setLoadState('idle');
            return;
        }

        let ignore = false;

        setLoadState('loading');

        fetchAllTransactions({ accountId })
            .then((items) => {
                if (ignore) {
                    return;
                }

                setTransactions(items);
                setLoadState('ready');
            })
            .catch(() => {
                if (ignore) {
                    return;
                }

                setTransactions([]);
                setLoadState('error');
            });

        return () => {
            ignore = true;
        };
    }, [accountId]);

    return { transactions, loadState, reload };
}
