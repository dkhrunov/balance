/**
 * Body for `POST /transactions/transfers`.
 * Both accounts must share {@link currency}; no FX conversion.
 */
export interface CreateTransferRequest {
    readonly fromAccountId: string;
    readonly toAccountId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description?: string;
}
