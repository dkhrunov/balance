import { BadRequestException } from '@nestjs/common';
import { Money } from '@balance/domain/money';
import { AccountBalance } from '@balance/domain/transactions';
import { TRANSACTION_ERROR_CODES, TransactionType } from '@balance/dto/transactions';
import { ITransactionsRepository } from './ports/outbound/transactions.repository';

/** Fields required to derive balance and check outbound funds. */
export type AccountFundsContext = {
    readonly id: string;
    readonly currency: string;
    readonly initialBalance: string;
};

/** A ledger row that this check is about to remove, so its effect is still in `currentBalance`. */
export type ReplacedLeg = {
    readonly accountId: string;
    readonly type: TransactionType;
    readonly amount: string;
    readonly currency: string;
};

/**
 * Balance available for a new outbound after removing `replacedLegs`.
 * An outbound leg is added back; an inbound leg is subtracted.
 *
 * @param currentBalance Derived balance that still includes the legs.
 * @param currency Account currency.
 * @param accountId Account the new outbound is drawn from.
 * @param replacedLegs Rows removed by the same replacement. Legs on other accounts are ignored.
 */
function balanceAvailableForReplacement(
    currentBalance: string,
    currency: string,
    accountId: string,
    replacedLegs: readonly ReplacedLeg[],
): string {
    let available = Money.create(currency, currentBalance);

    for (const leg of replacedLegs) {
        if (leg.accountId !== accountId || leg.currency !== currency) {
            continue;
        }

        const delta = Money.create(currency, leg.amount);

        available = AccountBalance.isIncreasingType(leg.type)
            ? Money.subtract(available, delta)
            : Money.add(available, delta);
    }

    return available.amount;
}

/**
 * Derives the account balance and rejects when `amount` would overdraw it.
 * `replacedLegs` are rows this operation removes; their effect is undone before the check.
 *
 * @param transactionsRepository Source of non-deleted account transactions.
 * @param account Account whose funds are checked (id, currency, initial balance).
 * @param amount Positive outbound amount already normalized as a decimal string.
 * @param replacedLegs Ledger rows removed in the same replacement. Empty for a plain create.
 * @throws {BadRequestException} With `TRANSACTION_INSUFFICIENT_FUNDS` when short.
 */
export async function assertSufficientOutboundFunds(
    transactionsRepository: ITransactionsRepository,
    account: AccountFundsContext,
    amount: string,
    replacedLegs: readonly ReplacedLeg[] = [],
): Promise<void> {
    const ledger = await transactionsRepository.findAccountTransactions(account.id);
    const derived = AccountBalance.derive(account.initialBalance, account.currency, ledger);
    const available = balanceAvailableForReplacement(derived, account.currency, account.id, replacedLegs);

    if (!AccountBalance.hasSufficientFunds(available, account.currency, amount)) {
        throw new BadRequestException({
            code: TRANSACTION_ERROR_CODES.insufficientFunds,
            message: 'Not enough balance for this transfer or expense',
            details: {},
        });
    }
}
