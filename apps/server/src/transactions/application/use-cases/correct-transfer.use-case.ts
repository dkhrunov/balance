import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { GET_ACCOUNT_USE_CASE, IGetAccountUseCase } from '../../../accounts';
import {
    CorrectTransferRequest,
    CorrectTransferResponse,
    TRANSACTION_DESCRIPTION_MAX_LENGTH,
    TRANSACTION_ERROR_CODES,
} from '@balance/dto/transactions';
import { Money, MoneyValidationError } from '@balance/domain/money';
import { APP_CLOCK, IAppClock } from '../../../time';
import { assertSufficientOutboundFunds } from '../assert-sufficient-outbound-funds';
import { toTransactionResponse } from '../mappers/transaction-response.mapper';
import { ICorrectTransferUseCase } from '../ports/inbound/correct-transfer.use-case';
import { ITransactionsRepository, TRANSACTIONS_REPOSITORY } from '../ports/outbound/transactions.repository';
import { isIsoDate } from '../transaction-cursor';

@Injectable()
export class CorrectTransferUseCase implements ICorrectTransferUseCase {
    public constructor(
        @Inject(TRANSACTIONS_REPOSITORY) private readonly transactionsRepository: ITransactionsRepository,
        @Inject(GET_ACCOUNT_USE_CASE) private readonly getAccountUseCase: IGetAccountUseCase,
        @Inject(APP_CLOCK) private readonly appClock: IAppClock,
    ) {}

    public async execute(
        actorUserId: string,
        transactionId: string,
        request: CorrectTransferRequest,
    ): Promise<CorrectTransferResponse> {
        if (request.fromAccountId === request.toAccountId) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.sameAccount,
                message: 'Transfer requires two different accounts',
                details: {},
            });
        }

        if (!isIsoDate(request.transactionDate)) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.validationFailed,
                message: 'transactionDate must be a valid YYYY-MM-DD date',
                details: {},
            });
        }

        if (request.transactionDate > this.appClock.today()) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.futureDate,
                message: 'Transaction date must not be in the future',
                details: {},
            });
        }

        const description = (request.description ?? '').trim();

        if (description.length > TRANSACTION_DESCRIPTION_MAX_LENGTH) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.validationFailed,
                message: `Description must be at most ${TRANSACTION_DESCRIPTION_MAX_LENGTH} characters`,
                details: {},
            });
        }

        let money: Money;

        try {
            money = Money.create(request.currency, request.amount);
        } catch (error) {
            if (error instanceof MoneyValidationError) {
                throw new BadRequestException({
                    code: TRANSACTION_ERROR_CODES.validationFailed,
                    message: error.message,
                    details: {},
                });
            }

            throw error;
        }

        if (money.amount.startsWith('-') || money.amount === '0' || money.amount === '0.00') {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.validationFailed,
                message: 'Amount must be a positive decimal value',
                details: {},
            });
        }

        const existing = await this.transactionsRepository.findActiveById(transactionId);

        if (!existing?.transferGroupId) {
            throw new NotFoundException({
                code: TRANSACTION_ERROR_CODES.notFound,
                message: 'Transaction not found',
                details: {},
            });
        }

        const legs = await this.transactionsRepository.findTransferLegs(existing.transferGroupId);

        if (!legs.some((leg) => leg.type === 'TRANSFER_OUT') || !legs.some((leg) => leg.type === 'TRANSFER_IN')) {
            throw new NotFoundException({
                code: TRANSACTION_ERROR_CODES.notFound,
                message: 'Transaction not found',
                details: {},
            });
        }

        const [fromAccount, toAccount] = await Promise.all([
            this.getAccountUseCase.execute(request.fromAccountId),
            this.getAccountUseCase.execute(request.toAccountId),
        ]);

        if (fromAccount.currency !== money.currency || toAccount.currency !== money.currency) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.currencyMismatch,
                message: 'Transfer currency must match both account currencies; FX is not supported',
                details: {},
            });
        }

        await assertSufficientOutboundFunds(this.transactionsRepository, fromAccount, money.amount, legs);

        const result = await this.transactionsRepository.correctTransfer({
            id: transactionId,
            expectedVersion: request.version,
            fromAccountId: fromAccount.id,
            toAccountId: toAccount.id,
            amount: money.amount,
            currency: money.currency,
            transactionDate: request.transactionDate,
            description,
            actorUserId,
        });

        if (result.kind === 'not_found') {
            throw new NotFoundException({
                code: TRANSACTION_ERROR_CODES.notFound,
                message: 'Transaction not found',
                details: {},
            });
        }

        if (result.kind === 'version_conflict') {
            throw new ConflictException({
                code: TRANSACTION_ERROR_CODES.versionConflict,
                message: 'Transaction was modified by another request',
                details: {},
            });
        }

        return {
            deleted: {
                transferGroupId: result.deleted.transferGroupId,
                in: toTransactionResponse(result.deleted.in),
                out: toTransactionResponse(result.deleted.out),
            },
            created: {
                transferGroupId: result.created.transferGroupId,
                in: toTransactionResponse(result.created.in),
                out: toTransactionResponse(result.created.out),
            },
        };
    }
}
