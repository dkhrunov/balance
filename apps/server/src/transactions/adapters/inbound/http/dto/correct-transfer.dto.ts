import {
    CorrectTransferRequest,
    CreateTransferRequest,
    TRANSACTION_DESCRIPTION_MAX_LENGTH,
} from '@balance/dto/transactions';
import { IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min } from 'class-validator';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

/** HTTP body for `POST /transactions/transfers/:id/correction`; compatible with {@link CorrectTransferRequest}. */
export class CorrectTransferDto implements CorrectTransferRequest {
    @IsUUID()
    public fromAccountId: string;

    @IsUUID()
    public toAccountId: string;

    @IsString()
    public amount: string;

    @IsString()
    @Matches(CURRENCY_CODE_PATTERN)
    public currency: CreateTransferRequest['currency'];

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
