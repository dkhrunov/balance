import { IncomeExpenseType } from '../models/transaction-type';

/** Body for `POST /transactions` (income or expense). */
export interface CreateTransactionRequest {
    readonly type: IncomeExpenseType;
    readonly accountId: string;
    readonly categoryId: string;
    readonly amount: string;
    readonly currency: string;
    /** ISO-8601 instant with `Z` or a numeric offset. A calendar day alone is rejected. */
    readonly transactionDate: string;
    readonly description?: string;
}
