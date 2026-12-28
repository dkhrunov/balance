import { sql } from '@ts-safeql/sql-tag';
import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { BalanceTransaction } from '@balance/domain/transactions';
import { DatabaseService } from '../../../../database/database.service';
import { TransactionModel } from '../../../application/models/transaction.model';
import type {
    CreateTransactionRecord,
    CreateTransferRecord,
    TransferLegs,
    ITransactionsRepository,
    FindActiveTransactionsQuery,
    CorrectTransactionRecord,
    CorrectTransactionResult,
    CorrectTransferRecord,
    CorrectTransferResult,
    SoftDeleteTransactionRecord,
    TransactionMutationResult,
} from '../../../application/ports/outbound/transactions.repository';
import { TransactionBalanceRecord } from './records/transaction-balance.record';
import { TransactionRecord } from './records/transaction.record';
import { TransferType } from '@balance/dto/transactions';

type TransferLeg = {
    readonly type: TransferType;
    readonly accountId: string;
    readonly transferGroupId: string;
    readonly amount: string;
    readonly currency: string;
    readonly transactionDate: string;
    readonly description: string;
    readonly actorUserId: string;
};

@Injectable()
export class PgTransactionsRepository implements ITransactionsRepository {
    public constructor(private readonly database: DatabaseService) {}

    public async findActive(query: FindActiveTransactionsQuery): Promise<readonly TransactionModel[]> {
        const createdByUserIds = query.createdByUserIds;
        const accountId = query.accountId;
        const type = query.type;
        const cursorTransactionDate = query.cursor?.transactionDate ?? null;
        const cursorCreatedAt = query.cursor?.createdAt ?? null;
        const cursorId = query.cursor?.id ?? null;

        const result = await this.database.getPool().query<TransactionRecord>(sql`
            SELECT
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
            FROM transactions
            WHERE deleted_at IS NULL
              AND (${accountId}::uuid IS NULL OR account_id = ${accountId}::uuid)
              AND (${type}::text IS NULL OR type = ${type})
              AND (
                ${createdByUserIds}::uuid[] IS NULL
                OR created_by = ANY(${createdByUserIds}::uuid[])
              )
              AND (
                (
                    ${cursorTransactionDate}::timestamptz IS NULL AND
                    ${cursorCreatedAt}::timestamptz IS NULL AND
                    ${cursorId}::timestamptz IS NULL
                )
                OR (transaction_date, created_at, id) <
                   (
                       ${cursorTransactionDate}::timestamptz,
                       ${cursorCreatedAt}::timestamptz,
                       ${cursorId}::uuid
                   )
              )
            ORDER BY transaction_date DESC, created_at DESC, id DESC
            LIMIT ${query.limit}
        `);

        return result.rows.map((row) => this.toTransactionModel(row));
    }

    public async findActiveById(id: string): Promise<TransactionModel | null> {
        const result = await this.database.getPool().query<TransactionRecord>(sql`
            SELECT
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
            FROM transactions
            WHERE id = ${id}::uuid
              AND deleted_at IS NULL
        `);

        return result.rows[0] ? this.toTransactionModel(result.rows[0]) : null;
    }

    public async findTransferLegs(transferGroupId: string): Promise<readonly TransactionModel[]> {
        const result = await this.database.getPool().query<TransactionRecord>(sql`
            SELECT
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
            FROM transactions
            WHERE transfer_group_id = ${transferGroupId}::uuid
              AND deleted_at IS NULL
            ORDER BY id
        `);

        return result.rows.map((row) => this.toTransactionModel(row));
    }

    public async findAccountTransactions(accountId: string): Promise<readonly BalanceTransaction[]> {
        const result = await this.database.getPool().query<TransactionBalanceRecord>(sql`
            SELECT
                type,
                amount::text AS amount,
                currency_code AS "currency"
            FROM transactions
            WHERE account_id = ${accountId}::uuid
              AND deleted_at IS NULL
        `);

        return result.rows.map((row) => this.toBalanceTransaction(row));
    }

    public async createTransaction(input: CreateTransactionRecord): Promise<TransactionModel> {
        const result = await this.database.getPool().query<TransactionRecord>(sql`
            INSERT INTO transactions (
                type,
                account_id,
                category_id,
                amount,
                currency_code,
                transaction_date,
                description,
                created_by,
                updated_by
            )
            VALUES (
                ${input.type},
                ${input.accountId}::uuid,
                ${input.categoryId}::uuid,
                ${input.amount}::numeric,
                ${input.currency},
                ${input.transactionDate}::timestamptz,
                ${input.description},
                ${input.actorUserId}::uuid,
                ${input.actorUserId}::uuid
            )
            RETURNING
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
        `);

        return this.toTransactionModel(result.rows[0]);
    }

    public async createTransfer(input: CreateTransferRecord): Promise<TransferLegs> {
        const client = await this.database.getPool().connect();

        try {
            await client.query('BEGIN');

            const groupResult = await client.query<{ id: string }>(sql`
                INSERT INTO transfer_groups DEFAULT VALUES
                RETURNING id
            `);
            const transferGroupId = groupResult.rows[0].id;

            const out = await this.insertTransferLeg(client, {
                type: 'TRANSFER_OUT',
                accountId: input.fromAccountId,
                transferGroupId,
                amount: input.amount,
                currency: input.currency,
                transactionDate: input.transactionDate,
                description: input.description,
                actorUserId: input.actorUserId,
            });

            const inbound = await this.insertTransferLeg(client, {
                type: 'TRANSFER_IN',
                accountId: input.toAccountId,
                transferGroupId,
                amount: input.amount,
                currency: input.currency,
                transactionDate: input.transactionDate,
                description: input.description,
                actorUserId: input.actorUserId,
            });

            await client.query('COMMIT');

            return { transferGroupId, out, in: inbound };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    public async softDelete(input: SoftDeleteTransactionRecord): Promise<TransactionMutationResult> {
        const client = await this.database.getPool().connect();

        try {
            await client.query('BEGIN');

            const existing = await client.query<TransactionRecord>(sql`
                SELECT
                    id,
                    type,
                    account_id AS "accountId",
                    category_id AS "categoryId",
                    transfer_group_id AS "transferGroupId",
                    amount::text AS amount,
                    currency_code AS "currency",
                    to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                    description,
                    version,
                    created_by AS "createdBy",
                    updated_by AS "updatedBy",
                    deleted_by AS "deletedBy",
                    to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                    updated_at AS "updatedAt",
                    deleted_at AS "deletedAt"
                FROM transactions
                WHERE id = ${input.id}::uuid
                  AND deleted_at IS NULL
                FOR UPDATE
            `);

            if (!existing.rows[0]) {
                await client.query('ROLLBACK');
                return this.resolveMutationMiss(input.id);
            }

            const target = existing.rows[0];

            if (target.version !== input.expectedVersion) {
                await client.query('ROLLBACK');
                return { kind: 'version_conflict' };
            }

            if (target.transferGroupId) {
                const legs = await this.deleteTransfer(client, target.transferGroupId, input.actorUserId);

                await client.query('COMMIT');

                const deletedTarget = legs.find((row) => row.id === input.id);

                if (!deletedTarget) {
                    return { kind: 'not_found' };
                }

                return { kind: 'ok', transaction: this.toTransactionModel(deletedTarget) };
            }

            const deleted = await this.deleteTransaction(client, input.id, input.expectedVersion, input.actorUserId);

            await client.query('COMMIT');

            if (!deleted) {
                return this.resolveMutationMiss(input.id);
            }

            return { kind: 'ok', transaction: this.toTransactionModel(deleted) };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    public async correctTransaction(input: CorrectTransactionRecord): Promise<CorrectTransactionResult> {
        const client = await this.database.getPool().connect();

        try {
            await client.query('BEGIN');

            const existing = await client.query<TransactionRecord>(sql`
                SELECT
                    id,
                    type,
                    account_id AS "accountId",
                    category_id AS "categoryId",
                    transfer_group_id AS "transferGroupId",
                    amount::text AS amount,
                    currency_code AS "currency",
                    to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                    description,
                    version,
                    created_by AS "createdBy",
                    updated_by AS "updatedBy",
                    deleted_by AS "deletedBy",
                    to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                    updated_at AS "updatedAt",
                    deleted_at AS "deletedAt"
                FROM transactions
                WHERE id = ${input.id}::uuid
                  AND deleted_at IS NULL
                FOR UPDATE
            `);
            const target = existing.rows[0];

            if (!target || target.transferGroupId) {
                await client.query('ROLLBACK');
                return { kind: 'not_found' };
            }

            if (target.version !== input.expectedVersion) {
                await client.query('ROLLBACK');
                return { kind: 'version_conflict' };
            }

            const deleted = await this.deleteTransaction(client, input.id, input.expectedVersion, input.actorUserId);

            if (!deleted) {
                await client.query('ROLLBACK');
                return { kind: 'not_found' };
            }

            const created = await client.query<TransactionRecord>(sql`
                INSERT INTO transactions (
                    type,
                    account_id,
                    category_id,
                    amount,
                    currency_code,
                    transaction_date,
                    description,
                    created_by,
                    updated_by
                )
                VALUES (
                    ${input.type},
                    ${input.accountId}::uuid,
                    ${input.categoryId}::uuid,
                    ${input.amount}::numeric,
                    ${input.currency},
                    ${input.transactionDate}::timestamptz,
                    ${input.description},
                    ${input.actorUserId}::uuid,
                    ${input.actorUserId}::uuid
                )
                RETURNING
                    id,
                    type,
                    account_id AS "accountId",
                    category_id AS "categoryId",
                    transfer_group_id AS "transferGroupId",
                    amount::text AS amount,
                    currency_code AS "currency",
                    to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                    description,
                    version,
                    created_by AS "createdBy",
                    updated_by AS "updatedBy",
                    deleted_by AS "deletedBy",
                    to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                    updated_at AS "updatedAt",
                    deleted_at AS "deletedAt"
            `);

            await client.query('COMMIT');

            return {
                kind: 'ok',
                deleted: this.toTransactionModel(deleted),
                created: this.toTransactionModel(created.rows[0]),
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    public async correctTransfer(input: CorrectTransferRecord): Promise<CorrectTransferResult> {
        const client = await this.database.getPool().connect();

        try {
            await client.query('BEGIN');

            const group = await client.query<{ transferGroupId: string | null }>(sql`
                SELECT transfer_group_id AS "transferGroupId"
                FROM transactions
                WHERE id = ${input.id}::uuid
                  AND deleted_at IS NULL
            `);
            const transferGroupId = group.rows[0]?.transferGroupId;

            if (!transferGroupId) {
                await client.query('ROLLBACK');

                return { kind: 'not_found' };
            }

            const locked = await client.query<TransactionRecord>(sql`
                SELECT
                    id,
                    type,
                    account_id AS "accountId",
                    category_id AS "categoryId",
                    transfer_group_id AS "transferGroupId",
                    amount::text AS amount,
                    currency_code AS "currency",
                    to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                    description,
                    version,
                    created_by AS "createdBy",
                    updated_by AS "updatedBy",
                    deleted_by AS "deletedBy",
                    to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                    updated_at AS "updatedAt",
                    deleted_at AS "deletedAt"
                FROM transactions
                WHERE transfer_group_id = ${transferGroupId}::uuid
                  AND deleted_at IS NULL
                ORDER BY id
                FOR UPDATE
            `);
            const target = locked.rows.find((row) => row.id === input.id);

            if (!target) {
                await client.query('ROLLBACK');
                return { kind: 'not_found' };
            }

            if (target.version !== input.expectedVersion) {
                await client.query('ROLLBACK');
                return { kind: 'version_conflict' };
            }

            const deletedLegs = await this.deleteTransfer(client, transferGroupId, input.actorUserId);
            const deletedInLeg = deletedLegs.find((row) => row.type === 'TRANSFER_IN');
            const deletedOutLeg = deletedLegs.find((row) => row.type === 'TRANSFER_OUT');

            if (!deletedInLeg || !deletedOutLeg) {
                await client.query('ROLLBACK');

                return { kind: 'not_found' };
            }

            const groupResult = await client.query<{ id: string }>(sql`
                INSERT INTO transfer_groups DEFAULT VALUES
                RETURNING id
            `);

            const createdGroupId = groupResult.rows[0].id;

            const inLeg = await this.insertTransferLeg(client, {
                type: 'TRANSFER_IN',
                accountId: input.toAccountId,
                transferGroupId: createdGroupId,
                amount: input.amount,
                currency: input.currency,
                transactionDate: input.transactionDate,
                description: input.description,
                actorUserId: input.actorUserId,
            });

            const outLeg = await this.insertTransferLeg(client, {
                type: 'TRANSFER_OUT',
                accountId: input.fromAccountId,
                transferGroupId: createdGroupId,
                amount: input.amount,
                currency: input.currency,
                transactionDate: input.transactionDate,
                description: input.description,
                actorUserId: input.actorUserId,
            });

            await client.query('COMMIT');

            return {
                kind: 'ok',
                deleted: {
                    transferGroupId,
                    in: this.toTransactionModel(deletedInLeg),
                    out: this.toTransactionModel(deletedOutLeg),
                },
                created: {
                    transferGroupId: createdGroupId,
                    in: inLeg,
                    out: outLeg,
                },
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    private async insertTransferLeg(client: PoolClient, input: TransferLeg): Promise<TransactionModel> {
        const result = await client.query<TransactionRecord>(sql`
            INSERT INTO transactions (
                type,
                account_id,
                category_id,
                transfer_group_id,
                amount,
                currency_code,
                transaction_date,
                description,
                created_by,
                updated_by
            )
            VALUES (
                ${input.type},
                ${input.accountId}::uuid,
                NULL,
                ${input.transferGroupId}::uuid,
                ${input.amount}::numeric,
                ${input.currency},
                ${input.transactionDate}::timestamptz,
                ${input.description},
                ${input.actorUserId}::uuid,
                ${input.actorUserId}::uuid
            )
            RETURNING
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
        `);

        return this.toTransactionModel(result.rows[0]);
    }

    /**
     * Deletes one income or expense row already locked in `client`'s transaction.
     *
     * @param client Open database transaction.
     * @param id Transaction id.
     * @param expectedVersion Version read under the lock.
     * @param actorUserId User recorded as the deleter.
     * @returns The deleted row, or `undefined` when the version no longer matches.
     */
    private async deleteTransaction(
        client: PoolClient,
        id: string,
        expectedVersion: number,
        actorUserId: string,
    ): Promise<TransactionRecord | undefined> {
        const result = await client.query<TransactionRecord>(sql`
            UPDATE transactions
            SET
                version = version + 1,
                updated_by = ${actorUserId}::uuid,
                updated_at = now(),
                deleted_by = ${actorUserId}::uuid,
                deleted_at = now()
            WHERE id = ${id}::uuid
              AND version = ${expectedVersion}
              AND deleted_at IS NULL
            RETURNING
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
        `);

        return result.rows[0];
    }

    /**
     * Deletes both legs of a transfer already locked in `client`'s transaction.
     *
     * @param client Open database transaction.
     * @param transferGroupId Group shared by the two legs.
     * @param actorUserId User recorded as the deleter.
     * @returns The deleted legs.
     */
    private async deleteTransfer(
        client: PoolClient,
        transferGroupId: string,
        actorUserId: string,
    ): Promise<TransactionRecord[]> {
        const result = await client.query<TransactionRecord>(sql`
            UPDATE transactions
            SET
                version = version + 1,
                updated_by = ${actorUserId}::uuid,
                updated_at = now(),
                deleted_by = ${actorUserId}::uuid,
                deleted_at = now()
            WHERE transfer_group_id = ${transferGroupId}::uuid
              AND deleted_at IS NULL
            RETURNING
                id,
                type,
                account_id AS "accountId",
                category_id AS "categoryId",
                transfer_group_id AS "transferGroupId",
                amount::text AS amount,
                currency_code AS "currency",
                to_char(transaction_date AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "transactionDate",
                description,
                version,
                created_by AS "createdBy",
                updated_by AS "updatedBy",
                deleted_by AS "deletedBy",
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "createdAt",
                updated_at AS "updatedAt",
                deleted_at AS "deletedAt"
        `);

        return result.rows;
    }

    private async resolveMutationMiss(id: string): Promise<TransactionMutationResult> {
        const result = await this.database.getPool().query<{ exists: boolean }>(sql`
            SELECT EXISTS(
                SELECT 1
                FROM transactions
                WHERE id = ${id}::uuid
                  AND deleted_at IS NULL
            ) AS exists
        `);

        if (result.rows[0]?.exists) {
            return { kind: 'version_conflict' };
        }

        return { kind: 'not_found' };
    }

    private toTransactionModel(record: TransactionRecord): TransactionModel {
        return {
            id: record.id,
            type: record.type,
            accountId: record.accountId,
            categoryId: record.categoryId,
            transferGroupId: record.transferGroupId,
            amount: record.amount,
            currency: record.currency,
            transactionDate: record.transactionDate,
            description: record.description,
            version: record.version,
            createdBy: record.createdBy,
            updatedBy: record.updatedBy,
            deletedBy: record.deletedBy,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
            deletedAt: record.deletedAt,
        };
    }

    private toBalanceTransaction(record: TransactionBalanceRecord): BalanceTransaction {
        return {
            type: record.type,
            amount: record.amount,
            currency: record.currency,
        };
    }
}
