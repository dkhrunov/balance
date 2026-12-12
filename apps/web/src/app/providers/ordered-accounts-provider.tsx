import { ReactNode } from 'react';
import { AccountsProvider } from '../../entities/account';
import { usePreferences } from '../../entities/preferences';

type OrderedAccountsProviderProps = {
    readonly children: ReactNode;
};

/**
 * Feeds the user's preferred account order into the accounts catalog.
 * Keeps `entities/account` from importing `entities/preferences`.
 *
 * @param props.children Catalog consumers, rendered inside {@link AccountsProvider}.
 */
export function OrderedAccountsProvider({ children }: OrderedAccountsProviderProps) {
    const { accountOrder } = usePreferences();

    return (
        <AccountsProvider accountOrder={accountOrder}>
            {children}
        </AccountsProvider>
    );
}
