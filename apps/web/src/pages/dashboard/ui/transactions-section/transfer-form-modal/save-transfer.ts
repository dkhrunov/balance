import { Account } from '@balance/dto/accounts';
import { CreateTransferRequest, Transaction, TransferType } from '@balance/dto/transactions';
import { TransactionsApi } from '../../../../../shared/api';

export type SaveTransferInput = {
    readonly existing: Transaction | null;
    readonly type: TransferType;
    readonly accountId: Account['id'];
    readonly otherAccountId: Account['id'];
    readonly currency: string;
    readonly amount: string;
    readonly transactionDate: string;
    readonly description: string;
};

/**
 * Persists a transfer. Editing replaces both legs in one request.
 * `TRANSFER_OUT` = from selected account to other account ; `TRANSFER_IN` = reverse.
 */
export async function saveTransfer(input: SaveTransferInput): Promise<void> {
    const isOutbound = input.type === 'TRANSFER_OUT';

    const request: CreateTransferRequest = {
        fromAccountId: isOutbound ? input.accountId : input.otherAccountId,
        toAccountId: isOutbound ? input.otherAccountId : input.accountId,
        amount: input.amount,
        currency: input.currency,
        transactionDate: input.transactionDate,
        description: input.description.trim() || undefined,
    };

    if (input.existing) {
        await TransactionsApi.correctTransfer(input.existing.id, {
            ...request,
            version: input.existing.version,
        });

        return;
    }

    await TransactionsApi.createTransfer(request);
}
