import { toISOTimestamp } from '@balance/date';
import type { Transaction } from '@balance/dto/transactions';
import type { TransactionModel } from '../models/transaction.model';

/**
 * Maps an application transaction model to the public wire contract.
 *
 * @param transaction Application-layer transaction.
 * @returns Contract `Transaction` response.
 */
export function toTransactionResponse(transaction: TransactionModel): Transaction {
    return {
        id: transaction.id,
        type: transaction.type,
        accountId: transaction.accountId,
        categoryId: transaction.categoryId,
        transferGroupId: transaction.transferGroupId,
        amount: transaction.amount,
        currency: transaction.currency,
        transactionDate: transaction.transactionDate,
        description: transaction.description,
        version: transaction.version,
        createdBy: transaction.createdBy,
        updatedBy: transaction.updatedBy,
        deletedBy: transaction.deletedBy,
        createdAt: transaction.createdAt,
        updatedAt: toISOTimestamp(transaction.updatedAt),
        deletedAt: transaction.deletedAt ? toISOTimestamp(transaction.deletedAt) : null,
    };
}
