import { describe, expect, it } from 'vitest';
import {
    endOfDay,
    fromISODate,
    isDateInRange,
    isValidISOTimestamp,
    fromISOTimestamp,
    addDays,
    addSeconds,
    startOfMonth,
    startOfDay,
    toISODate,
    toISOTimestamp,
} from './date';

describe('fromISODate', () => {
    it.each(['2026-01-05', '2024-02-29', '2026-12-31'])('parses %s as local midnight', (value) => {
        const date = fromISODate(value);

        expect(date).not.toBeNull();
        if (date === null) {
            throw new Error(`Expected ${value} to parse as a local calendar day`);
        }

        expect(toISODate(date)).toBe(value);
        expect([date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()]).toEqual([0, 0, 0, 0]);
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

describe('toISODate', () => {
    it('formats local Date fields with leading zeroes', () => {
        expect(toISODate(new Date(2026, 0, 5, 12))).toBe('2026-01-05');
    });

    it('reads the calendar day of a date-time in the device timezone', () => {
        const dateTime = new Date(2026, 11, 21, 23, 59, 59, 999).toISOString();

        expect(toISODate(dateTime)).toBe('2026-12-21');
    });
});

describe('isValidISOTimestamp', () => {
    it.each([
        '2026-12-21T23:59:59Z',
        '2026-12-21T23:59:59.123Z',
        '2026-12-21T23:59:59.123456789+03:00',
        '2026-12-21T23:59:59-05:30',
    ])('accepts a timestamp with timezone: %s', (value) => {
        expect(isValidISOTimestamp(value)).toBe(true);
    });

    it.each([
        '',
        '2026-12-21',
        '2026-12-21T23:59:59',
        '2026-12-21T23:59Z',
        '2026-12-21T23:59:59+0300',
        '2026-12-21T23:59:59.1234567890Z',
        '2026-13-21T23:59:59Z',
        '2026-02-31T23:59:59Z',
        '2026-12-21T25:00:00Z',
    ])('rejects invalid timestamp %s', (value) => {
        expect(isValidISOTimestamp(value)).toBe(false);
    });
});

describe('fromISOTimestamp', () => {
    it('parses offsets and zero sub-millisecond digits without losing precision', () => {
        expect(fromISOTimestamp('2026-09-01T18:04:05.123000+03:00')?.toISOString()).toBe('2026-09-01T15:04:05.123Z');
    });

    it('rejects non-zero precision finer than a JavaScript Date can represent', () => {
        expect(fromISOTimestamp('2026-09-01T18:04:05.123001+03:00')).toBeNull();
    });
});

describe('toISOTimestamp', () => {
    it('formats a Date as a canonical UTC timestamp with milliseconds', () => {
        expect(toISOTimestamp(new Date('2026-09-01T18:04:05.123+03:00'))).toBe('2026-09-01T15:04:05.123Z');
    });

    it('preserves the native RangeError for an invalid Date', () => {
        expect(() => toISOTimestamp(new Date(Number.NaN))).toThrow(RangeError);
    });
});

describe('startOfMonth', () => {
    it('returns local midnight on the first day without mutating its input', () => {
        const date = new Date(2026, 8, 21, 12, 34, 56, 789);

        expect(startOfMonth(date)).toEqual(new Date(2026, 8, 1, 0, 0, 0, 0));
        expect(date).toEqual(new Date(2026, 8, 21, 12, 34, 56, 789));
    });
});

describe('addDays', () => {
    it('adds calendar days while preserving local time and not mutating the input', () => {
        const date = new Date(2026, 0, 31, 12, 34, 56, 789);
        const nextDay = addDays(date, 1);

        expect(nextDay).toEqual(new Date(2026, 1, 1, 12, 34, 56, 789));
        expect(date).toEqual(new Date(2026, 0, 31, 12, 34, 56, 789));
    });

    it('supports negative calendar offsets and rejects fractional offsets', () => {
        expect(addDays(new Date(2024, 2, 1), -1)).toEqual(new Date(2024, 1, 29));
        expect(() => addDays(new Date(2026, 0, 1), 1.5)).toThrow(RangeError);
    });
});

describe('addSeconds', () => {
    it('adds elapsed seconds without mutating the input', () => {
        const date = new Date('2026-09-01T14:04:05.123Z');

        expect(addSeconds(date, 90)).toEqual(new Date('2026-09-01T14:05:35.123Z'));
        expect(date).toEqual(new Date('2026-09-01T14:04:05.123Z'));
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
