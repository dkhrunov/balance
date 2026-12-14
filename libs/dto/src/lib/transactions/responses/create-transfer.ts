import { Transaction } from '../models/transaction';

/** Both legs of an atomic transfer sharing one `transferGroupId`. */
export interface CreateTransferResponse {
    readonly transferGroupId: string;
    readonly in: Transaction;
    readonly out: Transaction;
}
