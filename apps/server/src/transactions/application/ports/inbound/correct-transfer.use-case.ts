import { CorrectTransferRequest, CorrectTransferResponse } from '@balance/dto/transactions';

/** Corrects both legs of a transfer. */
export interface ICorrectTransferUseCase {
    /**
     * @param actorUserId Authenticated user performing the correction.
     * @param transactionId Leg whose `version` must match. Both legs are corrected.
     * @param request Expected version and the new transfer fields.
     */
    execute(
        actorUserId: string,
        transactionId: string,
        request: CorrectTransferRequest,
    ): Promise<CorrectTransferResponse>;
}

export const CORRECT_TRANSFER_USE_CASE = Symbol('CORRECT_TRANSFER_USE_CASE');
