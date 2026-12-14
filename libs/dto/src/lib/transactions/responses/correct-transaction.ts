import { Transaction } from '../models/transaction';

/** Soft-deleted original and the new income/expense from one replacement. */
export interface CorrectTransactionResponse {
    readonly deleted: Transaction;
    readonly created: Transaction;
}
