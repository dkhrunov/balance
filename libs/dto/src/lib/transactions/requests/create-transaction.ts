import { IncomeExpenseType } from '../models/transaction-type';

/** Body for `POST /transactions` (income or expense). */
export interface CreateTransactionRequest {
    readonly type: IncomeExpenseType;
    readonly accountId: string;
    readonly categoryId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description?: string;
}
