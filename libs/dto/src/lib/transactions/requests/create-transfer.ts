/**
 * Body for `POST /transactions/transfers`.
 * Both accounts must share {@link currency}; no FX conversion.
 */
export interface CreateTransferRequest {
    readonly fromAccountId: string;
    readonly toAccountId: string;
    /** Positive decimal-safe amount; currency must match both accounts. */
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description?: string;
}
