import { TransactionType } from './transaction-type';

/** Financial operation posted to an account in the single app space. */
export interface Transaction {
    readonly id: string;
    readonly type: TransactionType;
    readonly accountId: string;
    /** Present for income/expense; `null` for transfer legs. */
    readonly categoryId: string | null;
    /** Shared id linking TRANSFER_OUT and TRANSFER_IN; `null` for income/expense. */
    readonly transferGroupId: string | null;
    /** Positive decimal-safe amount in {@link currency}. */
    readonly amount: string;
    readonly currency: string;
    /** ISO-8601 UTC instant of the **Transaction date**. */
    readonly transactionDate: string;
    readonly description: string;
    readonly version: number;
    readonly createdBy: string;
    readonly updatedBy: string;
    readonly deletedBy: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly deletedAt: string | null;
}
