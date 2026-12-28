import { describe, expect, it } from 'vitest';
import { resolveDateRangePreset } from './date-range';

describe('resolveDateRangePreset', () => {
    const today = new Date(2026, 8, 21, 12);

    it('resolves this month from the 1st', () => {
        expect(resolveDateRangePreset('thisMonth', today)).toEqual({
            from: new Date(2026, 8, 1),
            to: new Date(2026, 8, 21, 23, 59, 59, 999),
        });
    });

    it('resolves last 30 days inclusively', () => {
        expect(resolveDateRangePreset('last30Days', today)).toEqual({
            from: new Date(2026, 7, 23),
            to: new Date(2026, 8, 21, 23, 59, 59, 999),
        });
    });

    it('leaves all open', () => {
        expect(resolveDateRangePreset('all', today)).toEqual({ from: null, to: null });
    });
});

