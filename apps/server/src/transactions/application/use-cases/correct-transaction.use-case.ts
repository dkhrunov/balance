import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { GET_ACCOUNT_USE_CASE, IGetAccountUseCase } from '../../../accounts';
import { GET_CATEGORY_USE_CASE, IGetCategoryUseCase } from '../../../categories';
import {
    INCOME_EXPENSE_TYPES,
    CorrectTransactionRequest,
    CorrectTransactionResponse,
    TRANSACTION_DESCRIPTION_MAX_LENGTH,
    TRANSACTION_ERROR_CODES,
} from '@balance/dto/transactions';
import { Money, MoneyValidationError } from '@balance/domain/money';
import { APP_CLOCK, IAppClock } from '../../../time';
import { assertSufficientOutboundFunds } from '../assert-sufficient-outbound-funds';
import { toTransactionResponse } from '../mappers/transaction-response.mapper';
import { ICorrectTransactionUseCase } from '../ports/inbound/correct-transaction.use-case';
import { ITransactionsRepository, TRANSACTIONS_REPOSITORY } from '../ports/outbound/transactions.repository';
import { isIsoDate } from '../transaction-cursor';

@Injectable()
export class CorrectTransactionUseCase implements ICorrectTransactionUseCase {
    public constructor(
        @Inject(TRANSACTIONS_REPOSITORY) private readonly transactionsRepository: ITransactionsRepository,
        @Inject(GET_ACCOUNT_USE_CASE) private readonly getAccountUseCase: IGetAccountUseCase,
        @Inject(GET_CATEGORY_USE_CASE) private readonly getCategoryUseCase: IGetCategoryUseCase,
        @Inject(APP_CLOCK) private readonly appClock: IAppClock,
    ) {}

    public async execute(
        actorUserId: string,
        transactionId: string,
        request: CorrectTransactionRequest,
    ): Promise<CorrectTransactionResponse> {
        if (!(INCOME_EXPENSE_TYPES as readonly string[]).includes(request.type)) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.validationFailed,
                message: `Transaction type must be ${INCOME_EXPENSE_TYPES.join(' or ')}`,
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

        if (!existing || existing.transferGroupId) {
            throw new NotFoundException({
                code: TRANSACTION_ERROR_CODES.notFound,
                message: 'Transaction not found',
                details: {},
            });
        }

        const account = await this.getAccountUseCase.execute(request.accountId);

        if (account.currency !== money.currency) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.currencyMismatch,
                message: 'Transaction currency must match the account currency',
                details: {},
            });
        }

        const category = await this.getCategoryUseCase.execute(request.categoryId);

        if (category.type !== request.type) {
            throw new BadRequestException({
                code: TRANSACTION_ERROR_CODES.categoryTypeMismatch,
                message: 'Category type must match the transaction type',
                details: {},
            });
        }

        if (request.type === 'EXPENSE') {
            await assertSufficientOutboundFunds(this.transactionsRepository, account, money.amount, [existing]);
        }

        const result = await this.transactionsRepository.correctTransaction({
            id: transactionId,
            expectedVersion: request.version,
            type: request.type,
            accountId: account.id,
            categoryId: category.id,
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
            deleted: toTransactionResponse(result.deleted),
            created: toTransactionResponse(result.created),
        };
    }
}
