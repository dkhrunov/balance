import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { TransactionListCursor } from './ports/outbound/transactions.repository';
import { parseTransactionDate } from './transaction-date';

/**
 * Encodes a keyset cursor for transaction list pagination.
 *
 * @param cursor Sort key of the last item on the current page.
 */
export function encodeTransactionCursor(cursor: TransactionListCursor): string {
    const payload = `${cursor.transactionDate}|${cursor.createdAt.toISOString()}|${cursor.id}`;

    return Buffer.from(payload, 'utf8').toString('base64url');
}

/**
 * Decodes a keyset cursor from the list query string.
 *
 * @param value Opaque cursor from the client.
 * @throws {BadRequestException} When the cursor is malformed.
 */
export function decodeTransactionCursor(value: string): TransactionListCursor {
    let decoded: string;

    try {
        decoded = Buffer.from(value, 'base64url').toString('utf8');
    } catch {
        throw invalidCursor();
    }

    const parts = decoded.split('|');

    if (parts.length !== 3) {
        throw invalidCursor();
    }

    const [transactionDate, createdAtRaw, id] = parts;

    if (!parseTransactionDate(transactionDate) || id.length === 0) {
        throw invalidCursor();
    }

    const createdAt = new Date(createdAtRaw);

    if (Number.isNaN(createdAt.getTime())) {
        throw invalidCursor();
    }

    return { transactionDate, createdAt, id };
}

function invalidCursor(): BadRequestException {
    return new BadRequestException({
        code: TRANSACTION_ERROR_CODES.validationFailed,
        message: 'Invalid pagination cursor',
        details: {},
    });
}
