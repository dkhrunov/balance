import { BalanceTransaction } from '@balance/domain/transactions';
import { IncomeExpenseType, TransactionType } from '@balance/dto/transactions';
import { TransactionModel } from '../../models/transaction.model';

/** Result of an optimistic-concurrency mutation against the transactions store. */
export type TransactionMutationResult =
    | { readonly kind: 'ok'; readonly transaction: TransactionModel }
    | { readonly kind: 'not_found' }
    | { readonly kind: 'version_conflict' };

/** Cursor key for keyset pagination (newest first). */
export type TransactionListCursor = {
    readonly transactionDate: string;
    readonly createdAt: Date;
    readonly id: string;
};

/** Filters and pagination for finding active transactions. */
export type FindActiveTransactionsQuery = {
    readonly createdByUserIds: readonly string[] | null;
    readonly accountId: string | null;
    readonly type: TransactionType | null;
    readonly cursor: TransactionListCursor | null;
    readonly limit: number;
};

/** Input for inserting a new income/expense row. */
export type CreateTransactionRecord = {
    readonly type: IncomeExpenseType;
    readonly accountId: string;
    readonly categoryId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description: string;
    readonly actorUserId: string;
};

/** Input for inserting both legs of a same-currency transfer atomically. */
export type CreateTransferRecord = {
    readonly fromAccountId: string;
    readonly toAccountId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description: string;
    readonly actorUserId: string;
};

/** Both legs of a transfer. */
export type TransferLegs = {
    readonly transferGroupId: string;
    readonly in: TransactionModel;
    readonly out: TransactionModel;
};

/** Input for soft-deleting an active transaction with optimistic concurrency. */
export type SoftDeleteTransactionRecord = {
    readonly id: string;
    readonly expectedVersion: number;
    readonly actorUserId: string;
};

/** Input for replacing an income/expense in one database transaction. */
export type CorrectTransactionRecord = CreateTransactionRecord & {
    readonly id: string;
    readonly expectedVersion: number;
};

/** Input for replacing both legs of a transfer in one database transaction. */
export type CorrectTransferRecord = CreateTransferRecord & {
    readonly id: string;
    readonly expectedVersion: number;
};

/** Soft-deleted original and the inserted replacement, or a concurrency miss. */
export type CorrectTransactionResult =
    | { readonly kind: 'ok'; readonly deleted: TransactionModel; readonly created: TransactionModel }
    | { readonly kind: 'not_found' }
    | { readonly kind: 'version_conflict' };

/** Both removed legs and the new pair, or a concurrency miss. */
export type CorrectTransferResult =
    | {
          readonly kind: 'ok';
          readonly deleted: TransferLegs;
          readonly created: TransferLegs;
      }
    | { readonly kind: 'not_found' }
    | { readonly kind: 'version_conflict' };

/**
 * Persistence port for financial transactions (income, expense, transfer legs).
 */
export interface ITransactionsRepository {
    /**
     * Lists active transactions with attribution / account filters and keyset pagination.
     *
     * @param query Filters, cursor, and page size.
     */
    findActive(query: FindActiveTransactionsQuery): Promise<readonly TransactionModel[]>;

    /**
     * Loads an active transaction by id.
     *
     * @param id Transaction id.
     * @returns Transaction or `null` when missing or soft-deleted.
     */
    findActiveById(id: string): Promise<TransactionModel | null>;

    /**
     * Loads both active legs of a transfer.
     *
     * @param transferGroupId Group shared by the two legs.
     */
    findTransferLegs(transferGroupId: string): Promise<readonly TransactionModel[]>;

    /**
     * Loads non-deleted transactions for an account as balance rows (type/amount/currency).
     *
     * @param accountId Account whose transactions are returned.
     */
    findAccountTransactions(accountId: string): Promise<readonly BalanceTransaction[]>;

    /**
     * Inserts a new income/expense transaction.
     *
     * @param input Create fields and actor.
     */
    createTransaction(input: CreateTransactionRecord): Promise<TransactionModel>;

    /**
     * Inserts TRANSFER_OUT and TRANSFER_IN legs in one database transaction.
     *
     * @param input Transfer fields and actor.
     */
    createTransfer(input: CreateTransferRecord): Promise<TransferLegs>;

    /**
     * Soft-deletes an active transaction when `expectedVersion` matches.
     * Transfer legs soft-delete the whole `transferGroup` atomically.
     *
     * @param input Delete target, expected version, and actor.
     */
    softDelete(input: SoftDeleteTransactionRecord): Promise<TransactionMutationResult>;

    /**
     * Soft-deletes an income/expense and inserts its replacement in one database transaction.
     * A version miss or a missing row rolls the transaction back.
     *
     * @param input Target id, expected version, replacement fields, and actor.
     */
    correctTransaction(input: CorrectTransactionRecord): Promise<CorrectTransactionResult>;

    /**
     * Soft-deletes both legs of a transfer and inserts a new pair in one database transaction.
     * `expectedVersion` is checked on the leg `id`. A miss rolls the transaction back.
     *
     * @param input Leg id, expected version, new transfer fields, and actor.
     */
    correctTransfer(input: CorrectTransferRecord): Promise<CorrectTransferResult>;
}

export const TRANSACTIONS_REPOSITORY = Symbol('TRANSACTIONS_REPOSITORY');
