import { Account } from '@balance/dto/accounts';
import { Category } from '@balance/dto/categories';
import { CreateTransactionRequest, IncomeExpenseType, Transaction } from '@balance/dto/transactions';
import { TransactionsApi } from '../../../../../shared/api';

export type SaveTransactionInput = {
    readonly existing: Transaction | null;
    readonly type: IncomeExpenseType;
    readonly accountId: Account['id'];
    readonly categoryId: Category['id'];
    readonly currency: string;
    readonly amount: string;
    readonly transactionDate: string;
    readonly description: string;
};

/**
 * Persists an income/expense. Editing replaces the existing row in one request.
 */
export async function saveTransaction(input: SaveTransactionInput): Promise<void> {
    const description = input.description.trim() || undefined;

    const request: CreateTransactionRequest = {
        type: input.type,
        accountId: input.accountId,
        categoryId: input.categoryId,
        amount: input.amount,
        currency: input.currency,
        transactionDate: input.transactionDate,
        description,
    };

    if (input.existing) {
        await TransactionsApi.correctTransaction(input.existing.id, {
            ...request,
            version: input.existing.version,
        });

        return;
    }

    await TransactionsApi.createTransaction(request);
}
