import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from '@ts-safeql/sql-tag';
import argon2 from 'argon2';
import { config as loadEnv } from 'dotenv';
import request from 'supertest';
import { AppModule } from '../../../../app/app.module';
import { ApiExceptionFilter } from '../../../../app/api-exception.filter';
import { createValidationPipe } from '../../../../app/create-validation-pipe';
import { DatabaseService } from '../../../../database/database.service';

loadEnv({ path: resolve(__dirname, '../../../../../.env') });

const testEmail = 'transactions-integration@example.com';
const otherEmail = 'transactions-other@example.com';
const testPassword = randomBytes(24).toString('base64url');
const origin = 'http://localhost:4200';

function toCookieHeader(setCookie: string | string[] | undefined): string {
    if (!setCookie) {
        throw new Error('Expected authentication cookies');
    }

    const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];

    return cookies.map((cookie) => cookie.split(';', 1)[0]).join('; ');
}

describe('TransactionsController', () => {
    let app: INestApplication;
    let database: DatabaseService;
    let authCookies: string;
    let otherCookies: string;
    let userId: string;
    let otherUserId: string;
    let accountId: string;
    let secondAccountId: string;
    let usdAccountId: string;
    let incomeCategoryId: string;
    let expenseCategoryId: string;

    beforeAll(async () => {
        const module = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = module.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(createValidationPipe());
        app.useGlobalFilters(new ApiExceptionFilter());
        await app.init();
        database = app.get(DatabaseService);

        const passwordHash = await argon2.hash(testPassword, { type: argon2.argon2id });

        await database.getPool().query(sql`
            INSERT INTO users (email, display_name, password_hash, default_currency_code)
            VALUES
                (${testEmail}, ${'Transactions Integration'}, ${passwordHash}, ${'RUB'}),
                (${otherEmail}, ${'Transactions Other'}, ${passwordHash}, ${'RUB'})
            ON CONFLICT (email) DO UPDATE SET
                password_hash = EXCLUDED.password_hash,
                locale = 'en',
                theme = 'system'
        `);

        const users = await database.getPool().query<{ id: string; email: string }>(sql`
            SELECT id, email FROM users WHERE email IN (${testEmail}, ${otherEmail})
        `);
        userId = users.rows.find((row) => row.email === testEmail)!.id;
        otherUserId = users.rows.find((row) => row.email === otherEmail)!.id;

        const login = await request(app.getHttpServer())
            .post('/api/auth/login')
            .set('Origin', origin)
            .send({ email: testEmail, password: testPassword })
            .expect(201);
        authCookies = toCookieHeader(login.headers['set-cookie']);

        const otherLogin = await request(app.getHttpServer())
            .post('/api/auth/login')
            .set('Origin', origin)
            .send({ email: otherEmail, password: testPassword })
            .expect(201);
        otherCookies = toCookieHeader(otherLogin.headers['set-cookie']);

        const account = await request(app.getHttpServer())
            .post('/api/accounts')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ name: 'Cash', currency: 'RUB', initialBalance: '100.00' })
            .expect(201);
        accountId = account.body.id;

        const secondAccount = await request(app.getHttpServer())
            .post('/api/accounts')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ name: 'Bank', currency: 'RUB', initialBalance: '200.00' })
            .expect(201);
        secondAccountId = secondAccount.body.id;

        const usdAccount = await request(app.getHttpServer())
            .post('/api/accounts')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ name: 'USD card', currency: 'USD', initialBalance: '50.00' })
            .expect(201);
        usdAccountId = usdAccount.body.id;

        const incomeCategory = await request(app.getHttpServer())
            .post('/api/categories')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ type: 'INCOME', name: 'Salary' })
            .expect(201);
        incomeCategoryId = incomeCategory.body.id;

        const expenseCategory = await request(app.getHttpServer())
            .post('/api/categories')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ type: 'EXPENSE', name: 'Food' })
            .expect(201);
        expenseCategoryId = expenseCategory.body.id;
    });

    afterAll(async () => {
        await database.getPool().query(sql`
            DELETE FROM transactions
            WHERE created_by IN (${userId}::uuid, ${otherUserId}::uuid)
        `);
        await database.getPool().query(sql`
            DELETE FROM transfer_groups
            WHERE id NOT IN (
                SELECT transfer_group_id FROM transactions WHERE transfer_group_id IS NOT NULL
            )
        `);
        await database.getPool().query(sql`
            DELETE FROM categories WHERE created_by = ${userId}::uuid
        `);
        await database.getPool().query(sql`
            DELETE FROM accounts WHERE created_by = ${userId}::uuid
        `);
        await database.getPool().query(sql`
            DELETE FROM users WHERE email IN (${testEmail}, ${otherEmail})
        `);
        await app.close();
    });

    beforeEach(async () => {
        await database.getPool().query(sql`
            DELETE FROM transactions
            WHERE created_by IN (${userId}::uuid, ${otherUserId}::uuid)
        `);
        await database.getPool().query(sql`
            DELETE FROM transfer_groups
            WHERE id NOT IN (
                SELECT transfer_group_id FROM transactions WHERE transfer_group_id IS NOT NULL
            )
        `);
    });

    it('rejects unauthenticated access', async () => {
        await request(app.getHttpServer())
            .get('/api/transactions')
            .expect(401)
            .expect(({ body }) => {
                expect(body.code).toBe('AUTH_UNAUTHENTICATED');
            });
    });

    describe('transaction listing and retrieval', () => {
        let incomeId: string;
        let expenseId: string;
        let income: request.Response;

        beforeEach(async () => {
            income = await request(app.getHttpServer())
                .post('/api/transactions')
                .set('Origin', origin)
                .set('Cookie', authCookies)
                .send({
                    type: 'INCOME',
                    accountId,
                    categoryId: incomeCategoryId,
                    amount: '50.5',
                    currency: 'RUB',
                    transactionDate: '2026-09-01T00:00:00.000Z',
                    description: 'Paycheck',
                })
                .expect(201);

            incomeId = income.body.id;

            const expense = await request(app.getHttpServer())
                .post('/api/transactions')
                .set('Origin', origin)
                .set('Cookie', authCookies)
                .send({
                    type: 'EXPENSE',
                    accountId,
                    categoryId: expenseCategoryId,
                    amount: '10',
                    currency: 'RUB',
                    transactionDate: '2026-09-02T00:00:00.000Z',
                })
                .expect(201);

            expenseId = expense.body.id;

            await request(app.getHttpServer())
                .post('/api/transactions')
                .set('Origin', origin)
                .set('Cookie', otherCookies)
                .send({
                    type: 'EXPENSE',
                    accountId,
                    categoryId: expenseCategoryId,
                    amount: '3',
                    currency: 'RUB',
                    transactionDate: '2026-09-03T00:00:00.000Z',
                    description: 'Other user',
                })
                .expect(201);
        });

        it('creates an attributed income transaction', () => {
            expect(income.body).toMatchObject({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '50.50',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
                description: 'Paycheck',
                version: 1,
                createdBy: userId,
                deletedAt: null,
            });
        });

        it('lists transactions from all authors by default', async () => {
            const all = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(all.body.items).toHaveLength(3);
            expect(all.body.nextCursor).toBeNull();
        });

        it('filters transactions by the current author', async () => {
            const mine = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}&createdBy=me`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(mine.body.items).toHaveLength(2);
            expect(mine.body.items.every((item: { createdBy: string }) => item.createdBy === userId)).toBe(true);
        });

        it('filters transactions by a selected author', async () => {
            const byUsers = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}&createdBy=${otherUserId}`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(byUsers.body.items).toHaveLength(1);
            expect(byUsers.body.items[0].createdBy).toBe(otherUserId);
        });

        it('combines transaction type and author filters', async () => {
            const expenses = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}&type=EXPENSE&createdBy=me`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(expenses.body.items).toHaveLength(1);
            expect(expenses.body.items[0].id).toBe(expenseId);
        });

        it('paginates transactions with a cursor', async () => {
            const page1 = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}&limit=2`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(page1.body.items).toHaveLength(2);
            expect(page1.body.nextCursor).toBeTruthy();

            const page2 = await request(app.getHttpServer())
                .get(
                    `/api/transactions?accountId=${accountId}&limit=2&cursor=${encodeURIComponent(page1.body.nextCursor)}`,
                )
                .set('Cookie', authCookies)
                .expect(200);

            expect(page2.body.items).toHaveLength(1);
            expect(page2.body.nextCursor).toBeNull();
        });

        it('retrieves a transaction by id', async () => {
            await request(app.getHttpServer())
                .get(`/api/transactions/${incomeId}`)
                .set('Cookie', authCookies)
                .expect(200)
                .expect(({ body }) => {
                    expect(body.id).toBe(incomeId);
                });
        });

        it('soft-deletes a transaction and excludes it from retrieval', async () => {
            const deleted = await request(app.getHttpServer())
                .delete(`/api/transactions/${incomeId}`)
                .set('Origin', origin)
                .set('Cookie', authCookies)
                .send({ version: 1 })
                .expect(200);

            expect(deleted.body).toMatchObject({
                version: 2,
                deletedBy: userId,
            });
            expect(deleted.body.deletedAt).toBeTruthy();

            await request(app.getHttpServer())
                .get(`/api/transactions/${incomeId}`)
                .set('Cookie', authCookies)
                .expect(404)
                .expect(({ body }) => {
                    expect(body.code).toBe('TRANSACTION_NOT_FOUND');
                });
        });
    });

    it('rejects a category type mismatch', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: expenseCategoryId,
                amount: '10',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_CATEGORY_TYPE_MISMATCH');
            });
    });

    it('rejects a currency mismatch', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '10',
                currency: 'USD',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_CURRENCY_MISMATCH');
            });
    });

    it('rejects create without Origin (CSRF)', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '1',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(403)
            .expect(({ body }) => {
                expect(body.code).toBe('AUTH_CSRF_REJECTED');
            });
    });

    it('rejects stale version on delete', async () => {
        const created = await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '1',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(201);

        await request(app.getHttpServer())
            .delete(`/api/transactions/${created.body.id}`)
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ version: 1 })
            .expect(200);

        await request(app.getHttpServer())
            .delete(`/api/transactions/${created.body.id}`)
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({ version: 1 })
            .expect(404);
    });

    describe('same-currency transfers', () => {
        let transfer: request.Response;

        beforeEach(async () => {
            transfer = await request(app.getHttpServer())
                .post('/api/transactions/transfers')
                .set('Origin', origin)
                .set('Cookie', authCookies)
                .send({
                    fromAccountId: accountId,
                    toAccountId: secondAccountId,
                    amount: '25.5',
                    currency: 'RUB',
                    transactionDate: '2026-09-10T00:00:00.000Z',
                    description: 'Move cash',
                })
                .expect(201);
        });

        it('creates two linked transfer legs', () => {
            expect(transfer.body.transferGroupId).toBeTruthy();
            expect(transfer.body.out).toMatchObject({
                type: 'TRANSFER_OUT',
                accountId,
                categoryId: null,
                transferGroupId: transfer.body.transferGroupId,
                amount: '25.50',
                currency: 'RUB',
                description: 'Move cash',
            });
            expect(transfer.body.in).toMatchObject({
                type: 'TRANSFER_IN',
                accountId: secondAccountId,
                categoryId: null,
                transferGroupId: transfer.body.transferGroupId,
                amount: '25.50',
                currency: 'RUB',
            });
        });

        it('lists the outbound transfer leg by type', async () => {
            const listed = await request(app.getHttpServer())
                .get(`/api/transactions?accountId=${accountId}&type=TRANSFER_OUT`)
                .set('Cookie', authCookies)
                .expect(200);

            expect(listed.body.items).toHaveLength(1);
            expect(listed.body.items[0].id).toBe(transfer.body.out.id);
        });

        it('soft-deletes both transfer legs together', async () => {
            await request(app.getHttpServer())
                .delete(`/api/transactions/${transfer.body.out.id}`)
                .set('Origin', origin)
                .set('Cookie', authCookies)
                .send({ version: 1 })
                .expect(200);

            await request(app.getHttpServer())
                .get(`/api/transactions/${transfer.body.out.id}`)
                .set('Cookie', authCookies)
                .expect(404);

            await request(app.getHttpServer())
                .get(`/api/transactions/${transfer.body.in.id}`)
                .set('Cookie', authCookies)
                .expect(404);
        });
    });

    it('rejects a transfer to the same account', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: accountId,
                amount: '10',
                currency: 'RUB',
                transactionDate: '2026-09-10T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_TRANSFER_SAME_ACCOUNT');
            });
    });

    it('rejects a transfer across currencies', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: usdAccountId,
                amount: '10',
                currency: 'RUB',
                transactionDate: '2026-09-10T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_CURRENCY_MISMATCH');
            });
    });

    it('rejects an expense that exceeds the account balance', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '100.01',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_INSUFFICIENT_FUNDS');
            });
    });

    it('rejects a transfer that exceeds the account balance', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '100.01',
                currency: 'RUB',
                transactionDate: '2026-09-10T00:00:00.000Z',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_INSUFFICIENT_FUNDS');
            });
    });

    it('accepts an expense equal to the account balance', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '100.00',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(201);
    });

    it('stores a UTC instant', async () => {
        const stored = await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '12.00',
                currency: 'RUB',
                transactionDate: '2026-09-01T15:04:05.000Z',
            })
            .expect(201);

        expect(stored.body.transactionDate).toBe('2026-09-01T15:04:05.000Z');
    });

    it('normalizes an offset instant to UTC', async () => {
        const offset = await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '1.00',
                currency: 'RUB',
                transactionDate: '2026-09-01T18:04:05+03:00',
            })
            .expect(201);

        expect(offset.body.transactionDate).toBe('2026-09-01T15:04:05.000Z');
    });

    it('rejects a calendar day without an instant', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '1.00',
                currency: 'RUB',
                transactionDate: '2026-09-01',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_VALIDATION_FAILED');
            });
    });

    it('accepts an instant within the allowed clock skew', async () => {
        const withinSkew = new Date(Date.now() + 30_000).toISOString();
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '1.00',
                currency: 'RUB',
                transactionDate: withinSkew,
            })
            .expect(201);
    });

    it('rejects and does not store an instant more than 60 seconds ahead', async () => {
        const tooFar = new Date(Date.now() + 120_000).toISOString();
        await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'EXPENSE',
                accountId,
                categoryId: expenseCategoryId,
                amount: '1.00',
                currency: 'RUB',
                transactionDate: tooFar,
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_FUTURE_DATE');
            });

        const listed = await request(app.getHttpServer())
            .get(`/api/transactions?accountId=${accountId}`)
            .set('Cookie', authCookies)
            .expect(200);
        expect(listed.body.items.some((item: { transactionDate: string }) => item.transactionDate === tooFar)).toBe(
            false,
        );
    });

    it('gives both transfer legs the same instant', async () => {
        const instant = '2026-09-10T08:09:10.000Z';
        const transfer = await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '5.00',
                currency: 'RUB',
                transactionDate: instant,
            })
            .expect(201);

        expect(transfer.body.out.transactionDate).toBe(instant);
        expect(transfer.body.in.transactionDate).toBe(instant);
    });

    it('paginates both transfer legs without losing timestamp precision', async () => {
        const transactionDate = '2026-09-10T08:09:10.123456Z';
        const createdAt = '2026-09-11T08:09:10.654321Z';
        const transfer = await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '5.00',
                currency: 'RUB',
                transactionDate: '2026-09-10T08:09:10.000Z',
            })
            .expect(201);

        await database.getPool().query(sql`
            UPDATE transactions
            SET transaction_date = ${transactionDate}::timestamptz, created_at = ${createdAt}::timestamptz
            WHERE transfer_group_id = ${transfer.body.transferGroupId}::uuid
        `);

        const first = await request(app.getHttpServer())
            .get('/api/transactions?createdBy=me&limit=1')
            .set('Cookie', authCookies)
            .expect(200);
        expect(first.body.items).toHaveLength(1);
        expect(first.body.nextCursor).toBeTruthy();

        const second = await request(app.getHttpServer())
            .get(`/api/transactions?createdBy=me&limit=1&cursor=${encodeURIComponent(first.body.nextCursor)}`)
            .set('Cookie', authCookies)
            .expect(200);

        expect(second.body.items).toHaveLength(1);
        expect(first.body.items[0]).toMatchObject({ transactionDate, createdAt });
        expect(second.body.items[0]).toMatchObject({ transactionDate, createdAt });
        expect(new Set([first.body.items[0].id, second.body.items[0].id])).toEqual(
            new Set([transfer.body.out.id, transfer.body.in.id]),
        );
        expect(second.body.nextCursor).toBeNull();

        await request(app.getHttpServer())
            .get(`/api/transactions/${transfer.body.out.id}`)
            .set('Cookie', authCookies)
            .expect(200)
            .expect(({ body }) => {
                expect(body).toMatchObject({ transactionDate, createdAt });
            });
    });

    it('rejects a calendar day for a transfer', async () => {
        await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '5.00',
                currency: 'RUB',
                transactionDate: '2026-09-10',
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_VALIDATION_FAILED');
            });
    });

    it('rejects a transfer more than 60 seconds ahead', async () => {
        const tooFar = new Date(Date.now() + 120_000).toISOString();
        await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '5.00',
                currency: 'RUB',
                transactionDate: tooFar,
            })
            .expect(400)
            .expect(({ body }) => {
                expect(body.code).toBe('TRANSACTION_FUTURE_DATE');
            });
    });

    it('preserves the instant when correcting a transaction without changing its date', async () => {
        const instant = '2026-09-10T08:09:10.000Z';
        const income = await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '7.00',
                currency: 'RUB',
                transactionDate: instant,
            })
            .expect(201);

        const replacement = await request(app.getHttpServer())
            .post(`/api/transactions/${income.body.id}/correction`)
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '8.00',
                currency: 'RUB',
                transactionDate: instant,
                version: 1,
            })
            .expect(201);

        expect(replacement.body.created.transactionDate).toBe(instant);
    });

    it('preserves the instant when correcting a transfer without changing its date', async () => {
        const instant = '2026-09-10T08:09:10.000Z';
        const transfer = await request(app.getHttpServer())
            .post('/api/transactions/transfers')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '5.00',
                currency: 'RUB',
                transactionDate: instant,
            })
            .expect(201);

        const transferCorrection = await request(app.getHttpServer())
            .post(`/api/transactions/transfers/${transfer.body.out.id}/correction`)
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                fromAccountId: accountId,
                toAccountId: secondAccountId,
                amount: '6.00',
                currency: 'RUB',
                transactionDate: instant,
                version: 1,
            })
            .expect(201);

        expect(transferCorrection.body.created.out.transactionDate).toBe(instant);
        expect(transferCorrection.body.created.in.transactionDate).toBe(instant);
    });

    it('lists an instant already stored in the future', async () => {
        const created = await request(app.getHttpServer())
            .post('/api/transactions')
            .set('Origin', origin)
            .set('Cookie', authCookies)
            .send({
                type: 'INCOME',
                accountId,
                categoryId: incomeCategoryId,
                amount: '2.00',
                currency: 'RUB',
                transactionDate: '2026-09-01T00:00:00.000Z',
            })
            .expect(201);

        const futureInstant = '2099-01-01T00:00:00.000Z';
        await database.getPool().query(sql`
            UPDATE transactions
            SET transaction_date = ${futureInstant}::timestamptz
            WHERE id = ${created.body.id}::uuid
        `);

        const listed = await request(app.getHttpServer())
            .get(`/api/transactions?accountId=${accountId}`)
            .set('Cookie', authCookies)
            .expect(200);
        expect(listed.body.items).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: created.body.id,
                    transactionDate: futureInstant,
                }),
            ]),
        );
    });
});
