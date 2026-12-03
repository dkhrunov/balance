import { Transaction } from '../models/transaction';

/** Both legs of an atomic transfer sharing one `transferGroupId`. */
export interface CreateTransferResponse {
    readonly transferGroupId: string;
    readonly out: Transaction;
    readonly in: Transaction;
}
