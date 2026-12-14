import { sql } from '@ts-safeql/sql-tag';
import { Injectable } from '@nestjs/common';
import { CurrencyItem } from '@balance/dto/currencies';
import { DatabaseService } from '../../../../database/database.service';
import { ICurrenciesRepository } from '../../../application/ports/outbound/currencies.repository';
import { CurrencyRecord } from './records/currency.record';

@Injectable()
export class PgCurrenciesRepository implements ICurrenciesRepository {
    public constructor(private readonly database: DatabaseService) {}

    public async findAll(): Promise<readonly CurrencyItem[]> {
        const result = await this.database.getPool().query<CurrencyRecord>(sql`
            SELECT key, symbol
            FROM currencies
            ORDER BY key
        `);

        return result.rows.map((record) => this.toCurrencyItem(record));
    }

    private toCurrencyItem(record: CurrencyRecord): CurrencyItem {
        return {
            key: record.key,
            symbol: record.symbol,
        };
    }
}
