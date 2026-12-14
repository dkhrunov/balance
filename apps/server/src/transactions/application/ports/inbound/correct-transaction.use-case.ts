import { CorrectTransactionRequest, CorrectTransactionResponse } from '@balance/dto/transactions';

/** Corrects an income or expense. */
export interface ICorrectTransactionUseCase {
    /**
     * @param actorUserId Authenticated user performing the correction.
     * @param transactionId Income or expense being corrected.
     * @param request Expected version and the corrected fields.
     */
    execute(
        actorUserId: string,
        transactionId: string,
        request: CorrectTransactionRequest,
    ): Promise<CorrectTransactionResponse>;
}

export const CORRECT_TRANSACTION_USE_CASE = Symbol('CORRECT_TRANSACTION_USE_CASE');
