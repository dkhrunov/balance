import { Transaction } from '../models/transaction';

/** Both removed legs and the new transfer from one replacement. */
export interface CorrectTransferResponse {
    readonly deleted: {
        readonly transferGroupId: string;
        readonly in: Transaction;
        readonly out: Transaction;
    };
    readonly created: {
        readonly transferGroupId: string;
        readonly in: Transaction;
        readonly out: Transaction;
    };
}
