/**
 * Body for `POST /transactions/transfers`.
 * Both accounts must share {@link currency}; no FX conversion.
 */
export interface CreateTransferRequest {
    readonly fromAccountId: string;
    readonly toAccountId: string;
    readonly amount: string;
    readonly currency: string;
    /** ISO-8601 instant with `Z` or a numeric offset. A calendar day alone is rejected. */
    readonly transactionDate: string;
    readonly description?: string;
}
