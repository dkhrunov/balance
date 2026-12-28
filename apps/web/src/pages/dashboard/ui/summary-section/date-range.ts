import { endOfDay } from '../../../../shared/lib/date';
import type { DateRange } from '../../../../shared/lib/date';

export type DateRangePreset = 'thisMonth' | 'last30Days' | 'last90Days' | 'all';

/**
 * Resolves a dashboard date-range preset to inclusive bounds covering full local days.
 * `all` leaves both bounds null (no date filter).
 *
 * @param preset Named range preset.
 * @param today Reference calendar day (defaults to local today).
 * @returns The start of the first day and the end of the last day, or open bounds.
 */
export function resolveDateRangePreset(preset: DateRangePreset, today: Date = new Date()): DateRange {
    if (preset === 'all') {
        return { from: null, to: null };
    }

    const to = endOfDay(today);

    if (preset === 'thisMonth') {
        const from = new Date(today.getFullYear(), today.getMonth(), 1);
        return { from, to };
    }

    const days = preset === 'last30Days' ? 30 : 90;
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));

    return { from, to };
}

