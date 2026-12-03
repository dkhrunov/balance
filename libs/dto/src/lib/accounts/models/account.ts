import { AccountIcon } from './account-icon';

/** Financial account in the single app space (no per-user ownership). */
export interface Account {
    readonly id: string;
    readonly name: string;
    /** Carbon icon component name (e.g. `Wallet`); validated for length only on the API. */
    readonly icon: AccountIcon;
    readonly currency: string;
    /** Decimal-safe starting balance in {@link currency}. */
    readonly initialBalance: string;
    readonly version: number;
    readonly createdBy: string;
    readonly updatedBy: string;
    readonly deletedBy: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly deletedAt: string | null;
}
