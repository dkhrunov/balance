import { toISOTimestamp } from '@balance/date';
import { Account } from '@balance/dto/accounts';
import { AccountModel } from '../models/account.model';

/**
 * Maps an application account model to the public wire contract.
 *
 * @param account Application-layer account.
 * @returns Contract `Account` response.
 */
export function toAccountResponse(account: AccountModel): Account {
    return {
        id: account.id,
        name: account.name,
        icon: account.icon,
        currency: account.currency,
        initialBalance: account.initialBalance,
        version: account.version,
        createdBy: account.createdBy,
        updatedBy: account.updatedBy,
        deletedBy: account.deletedBy,
        createdAt: toISOTimestamp(account.createdAt),
        updatedAt: toISOTimestamp(account.updatedAt),
        deletedAt: account.deletedAt ? toISOTimestamp(account.deletedAt) : null,
    };
}
