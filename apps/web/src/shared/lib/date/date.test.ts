import { describe, expect, it } from 'vitest';
import { endOfDay, fromISODate, isDateInRange, isValidISODateTime, startOfDay, toISODate } from './date';

describe('isDateInRange', () => {
    it('filters by inclusive bounds', () => {
        const range = { from: '2026-09-01', to: '2026-09-21' };

        expect(isDateInRange('2026-09-01', range)).toBe(true);
        expect(isDateInRange('2026-09-21', range)).toBe(true);
        expect(isDateInRange('2026-08-31', range)).toBe(false);
        expect(isDateInRange('2026-09-22', range)).toBe(false);
    });

    it('compares mixed inputs by exact time, including timezone offsets and milliseconds', () => {
        const range = {
            from: new Date('2026-09-21T09:00:00Z'),
            to: '2026-09-21T12:30:00+03:00',
        };

        expect(isDateInRange('2026-09-21T12:00:00+03:00', range)).toBe(true);
        expect(isDateInRange(new Date('2026-09-21T09:30:00Z'), range)).toBe(true);
        expect(isDateInRange('2026-09-21T08:59:59.999Z', range)).toBe(false);
        expect(isDateInRange('2026-09-21T09:30:00.001Z', range)).toBe(false);
    });

    it('leaves null bounds open and interprets date-only bounds as midnight UTC', () => {
        expect(isDateInRange('2026-09-21T00:00:00Z', { from: null, to: '2026-09-21' })).toBe(true);
        expect(isDateInRange('2026-09-21T00:00:00.001Z', { from: null, to: '2026-09-21' })).toBe(false);
        expect(isDateInRange('2026-09-22T00:00:00Z', { from: '2026-09-21', to: null })).toBe(true);
    });

    it('rejects invalid dates and bounds', () => {
        expect(isDateInRange('2026-09-31', { from: null, to: null })).toBe(false);
        expect(isDateInRange(new Date(NaN), { from: null, to: null })).toBe(false);
        expect(isDateInRange('2026-09-01', { from: '', to: null })).toBe(false);
        expect(isDateInRange('2026-09-01', { from: null, to: new Date(NaN) })).toBe(false);
    });
});

describe('toISODate', () => {
    it('formats local Date fields with leading zeroes', () => {
        expect(toISODate(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
    });

    it('reads the calendar day of a date-time in the device timezone', () => {
        const dateTime = new Date(2026, 11, 21, 23, 59, 59, 999).toISOString();

        expect(toISODate(dateTime)).toBe('2026-12-21');
    });
});

describe('fromISODate', () => {
    it.each(['2026-01-05', '2024-02-29', '2026-12-31'])('parses %s as local midnight', (value) => {
        const date = fromISODate(value);

        expect(date).not.toBeNull();
        expect(toISODate(date!)).toBe(value);
        expect([date!.getHours(), date!.getMinutes(), date!.getSeconds(), date!.getMilliseconds()]).toEqual([
            0, 0, 0, 0,
        ]);
    });

    it.each([
        '',
        '2026-1-05',
        '2026-01-5',
        '2026-01-05T00:00:00Z',
        '2026-00-01',
        '2026-13-01',
        '2026-01-00',
        '2026-04-31',
        '2025-02-29',
    ])('rejects invalid calendar day %s', (value) => {
        expect(fromISODate(value)).toBeNull();
    });
});

describe('isValidISODateTime', () => {
    it.each([
        '2026-12-21T23:59:59Z',
        '2026-12-21T23:59:59.123Z',
        '2026-12-21T23:59:59.123456789+03:00',
        '2026-12-21T23:59:59-05:30',
    ])('accepts date-time with a timezone: %s', (value) => {
        expect(isValidISODateTime(value)).toBe(true);
    });

    it.each([
        '',
        '2026-12-21',
        '2026-12-21T23:59:59',
        '2026-12-21T23:59Z',
        '2026-12-21T23:59:59+0300',
        '2026-12-21T23:59:59.1234567890Z',
        '2026-13-21T23:59:59Z',
        '2026-12-21T25:00:00Z',
    ])('rejects invalid date-time %s', (value) => {
        expect(isValidISODateTime(value)).toBe(false);
    });
});

describe('startOfDay', () => {
    it('returns local midnight without mutating its input', () => {
        const date = new Date(2026, 0, 5, 12, 34, 56, 789);

        expect(startOfDay(date)).toEqual(new Date(2026, 0, 5, 0, 0, 0, 0));
        expect(date).toEqual(new Date(2026, 0, 5, 12, 34, 56, 789));
    });
});

describe('endOfDay', () => {
    it('returns the end of the local day without mutating the input', () => {
        const date = new Date(2026, 0, 5, 10, 15, 30, 123);
        const originalTime = date.getTime();
        const result = endOfDay(date);

        expect(result).not.toBe(date);
        expect(result).toEqual(new Date(2026, 0, 5, 23, 59, 59, 999));
        expect(date.getTime()).toBe(originalTime);
    });
});
