import { CreateTransferRequest } from './create-transfer';

/**
 * Body for `POST /transactions/transfers/:id/correction`.
 * Soft-deletes both legs of the transfer that contains `:id` when `version` matches that leg,
 * then creates a new transfer.
 */
export interface CorrectTransferRequest extends CreateTransferRequest {
    readonly fromAccountId: string;
    readonly toAccountId: string;
    readonly amount: string;
    readonly currency: string;
    /** ISO-8601 instant with `Z` or a numeric offset. A calendar day alone is rejected. */
    readonly transactionDate: string;
    readonly description?: string;
    readonly version: number;
}
