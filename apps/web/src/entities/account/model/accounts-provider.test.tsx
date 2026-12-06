import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Account } from '@balance/dto/accounts';
import { ReactNode } from 'react';
import { vi } from 'vitest';
import { AccountsProvider, useAccounts } from './accounts-provider';

const api = vi.hoisted(() => ({
    queryAccounts: vi.fn(),
    createAccount: vi.fn(),
    updateAccount: vi.fn(),
    deleteAccount: vi.fn(),
}));

vi.mock('../../../shared/api', () => ({
    AccountsApi: {
        queryAccounts: () => api.queryAccounts(),
        createAccount: (request: unknown) => api.createAccount(request),
        updateAccount: (accountId: string, request: unknown) => api.updateAccount(accountId, request),
        deleteAccount: (accountId: string, request: unknown) => api.deleteAccount(accountId, request),
    },
}));

vi.mock('../../../shared/auth', () => ({
    useAuth: () => ({ status: 'authenticated' }),
}));

vi.mock('../../../shared/preferences', () => ({
    usePreferences: () => ({ accountOrder: [] }),
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

function account(overrides: Partial<Account> = {}): Account {
    return {
        id: 'a1',
        name: 'Cash',
        icon: 'Wallet',
        currency: 'USD',
        initialBalance: '0',
        version: 1,
        createdBy: 'user',
        updatedBy: 'user',
        deletedBy: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
        ...overrides,
    };
}

function Probe(): ReactNode {
    const catalog = useAccounts();

    return (
        <div>
            <p>
                {catalog.loadState}:{catalog.accounts.map((item) => `${item.id}:${item.name}:${item.version}`).join(',')}
            </p>
            <button
                type="button"
                onClick={() => {
                    void catalog
                        .createAccount({ name: 'Card', currency: 'USD', initialBalance: '10', icon: 'Wallet' })
                        .catch(() => undefined);
                }}
            >
                create
            </button>
            <button
                type="button"
                onClick={() => {
                    void catalog
                        .updateAccount('a1', { name: 'Cash renamed', icon: 'Wallet', version: 1 })
                        .catch(() => undefined);
                }}
            >
                update
            </button>
            <button
                type="button"
                onClick={() => {
                    void catalog.deleteAccount('a1', { version: 1 }).catch(() => undefined);
                }}
            >
                delete
            </button>
        </div>
    );
}

describe('AccountsProvider writes', () => {
    const cash = account();

    beforeEach(() => {
        api.queryAccounts.mockReset();
        api.createAccount.mockReset();
        api.updateAccount.mockReset();
        api.deleteAccount.mockReset();
        api.queryAccounts.mockResolvedValue({ items: [cash] });
    });

    async function renderReady(): Promise<void> {
        render(
            <AccountsProvider>
                <Probe />
            </AccountsProvider>,
        );

        await waitFor(() => {
            expect(screen.getByText('ready:a1:Cash:1')).toBeInTheDocument();
        });
    }

    it('appends an account after create succeeds', async () => {
        api.createAccount.mockResolvedValue(account({ id: 'a2', name: 'Card', initialBalance: '10' }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'create' }));

        await waitFor(() => {
            expect(screen.getByText('ready:a1:Cash:1,a2:Card:1')).toBeInTheDocument();
        });
    });

    it('replaces an account after update succeeds', async () => {
        api.updateAccount.mockResolvedValue(account({ name: 'Cash renamed', version: 2 }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'update' }));

        await waitFor(() => {
            expect(screen.getByText('ready:a1:Cash renamed:2')).toBeInTheDocument();
        });
    });

    it('drops an account after delete succeeds', async () => {
        api.deleteAccount.mockResolvedValue(account({ deletedAt: '2026-01-02T00:00:00.000Z', deletedBy: 'user' }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'delete' }));

        await waitFor(() => {
            expect(screen.getByText('ready:')).toBeInTheDocument();
        });
    });

    it('leaves the catalog unchanged when create fails', async () => {
        api.createAccount.mockRejectedValue(new Error('nope'));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'create' }));

        await waitFor(() => {
            expect(api.createAccount).toHaveBeenCalled();
        });
        expect(screen.getByText('ready:a1:Cash:1')).toBeInTheDocument();
    });
});
