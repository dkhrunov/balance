import { BadRequestException } from '@nestjs/common';
import { TRANSACTION_ERROR_CODES } from '@balance/dto/transactions';
import { validateTransactionDate } from './validate-transaction-date';

describe('validateTransactionDate', () => {
    const now = new Date('2026-09-01T15:00:00.000Z');

    it('returns a UTC instant unchanged when given a valid timestamp', () => {
        expect(validateTransactionDate('2026-09-01T14:04:05.123Z', now)).toBe('2026-09-01T14:04:05.123Z');
    });

    it('normalizes a valid numeric offset to UTC', () => {
        expect(validateTransactionDate('2026-09-01T17:04:05.123+03:00', now)).toBe('2026-09-01T14:04:05.123Z');
    });

    it.each(['2026-09-01', '2026-02-31T12:00:00Z', '2026-09-01T14:04:05.123001Z', 'not-a-timestamp'])(
        'rejects invalid timestamp %s with the validation error code',
        (value) => {
            const error = captureBadRequest(() => validateTransactionDate(value, now));

            expect(error.getStatus()).toBe(400);
            expect(error.getResponse()).toMatchObject({
                code: TRANSACTION_ERROR_CODES.validationFailed,
            });
        },
    );

    it('allows a timestamp exactly 60 seconds ahead of the server clock', () => {
        expect(validateTransactionDate('2026-09-01T15:01:00.000Z', now)).toBe('2026-09-01T15:01:00.000Z');
    });

    it('rejects a timestamp more than 60 seconds ahead with the future-date error code', () => {
        const error = captureBadRequest(() => validateTransactionDate('2026-09-01T15:01:00.001Z', now));

        expect(error.getStatus()).toBe(400);
        expect(error.getResponse()).toMatchObject({
            code: TRANSACTION_ERROR_CODES.futureDate,
        });
    });

    it('allows a timestamp in the past', () => {
        expect(validateTransactionDate('1900-01-01T00:00:00Z', now)).toBe('1900-01-01T00:00:00.000Z');
    });
});

function captureBadRequest(action: () => unknown): BadRequestException {
    try {
        action();
    } catch (error) {
        if (error instanceof BadRequestException) {
            return error;
        }

        throw error;
    }

    throw new Error('Expected validation to throw a BadRequestException');
}
