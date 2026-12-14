import {
    CorrectTransactionRequest,
    CreateTransactionRequest,
    INCOME_EXPENSE_TYPES,
    TRANSACTION_DESCRIPTION_MAX_LENGTH,
} from '@balance/dto/transactions';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

/** HTTP body for `POST /transactions/:id/correction`; compatible with {@link CorrectTransactionRequest}. */
export class CorrectTransactionDto implements CorrectTransactionRequest {
    @IsIn([...INCOME_EXPENSE_TYPES])
    public type: CreateTransactionRequest['type'];

    @IsUUID()
    public accountId: string;

    @IsUUID()
    public categoryId: string;

    @IsString()
    public amount: string;

    @IsString()
    @Matches(CURRENCY_CODE_PATTERN)
    public currency: CreateTransactionRequest['currency'];

    @IsString()
    @Matches(ISO_DATE_PATTERN)
    public transactionDate: string;

    @IsOptional()
    @IsString()
    @MaxLength(TRANSACTION_DESCRIPTION_MAX_LENGTH)
    public description?: string;

    @IsInt()
    @Min(1)
    public version: number;
}
