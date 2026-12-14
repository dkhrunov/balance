import { IncomeExpenseType } from '../models/transaction-type';

/**
 * Body for `POST /transactions/:id/correction`.
 * Soft-deletes the income/expense at `:id` when `version` matches, then creates the replacement.
 */
export interface CorrectTransactionRequest {
    readonly type: IncomeExpenseType;
    readonly accountId: string;
    readonly categoryId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description?: string;
    readonly version: number;
}
