import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { GET_ACCOUNT_USE_CASE, IGetAccountUseCase } from '../../../accounts';
import { GET_CATEGORY_USE_CASE, IGetCategoryUseCase } from '../../../categories';
import { CreateTransactionRequest, TRANSACTION_ERROR_CODES, Transaction } from '@balance/dto/transactions';
import { Money, MoneyValidationError } from '@balance/domain/money';
import { APP_CLOCK, IAppClock } from '../../../time';
import { assertSufficientOutboundFunds } from '../assert-sufficient-outbound-funds';
import { toTransactionResponse } from '../mappers/transaction-response.mapper';
import { ICreateTransactionUseCase } from '../ports/inbound/create-transaction.use-case';
import { ITransactionsRepository, TRANSACTIONS_REPOSITORY } from '../ports/outbound/transactions.repository';
import { isIsoDate } from '../transaction-cursor';

@Injectable()
export class CreateTransactionUseCase implements ICreateTransactionUseCase {
    public constructor(
        @Inject(TRANSACTIONS_REPOSITORY) private readonly transactionsRepository: ITransactionsRepository,
        @Inject(GET_ACCOUNT_USE_CASE) private readonly getAccountUseCase: IGetAccountUseCase,
        @Inject(GET_CATEGORY_USE_CASE) private readonly getCategoryUseCase: IGetCategoryUseCase,
        @Inject(APP_CLOCK) private readonly appClock: IAppClock,
    ) {}

    public async execute(actorUserId: string, request: CreateTransactionRequest): Promise<Transaction> {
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
            await assertSufficientOutboundFunds(this.transactionsRepository, account, money.amount);
        }

        const transaction = await this.transactionsRepository.createTransaction({
            type: request.type,
            accountId: account.id,
            categoryId: category.id,
            amount: money.amount,
            currency: money.currency,
            transactionDate: request.transactionDate,
            description,
            actorUserId,
        });

        return toTransactionResponse(transaction);
    }
}
