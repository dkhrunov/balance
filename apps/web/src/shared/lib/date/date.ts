const CALENDAR_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const ISO_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

/** Inclusive date-time bounds; null means that the bound is open. */
export type DateRange = {
    readonly from: Date | string | null;
    readonly to: Date | string | null;
};

/**
 * Formats a date using the device's local calendar fields.
 *
 * @param value A valid Date or ISO-8601 date-time with a timezone offset.
 * @returns The local calendar day as `YYYY-MM-DD`.
 */
export function toISODate(value: Date | string): string {
    const date = typeof value === 'string' ? new Date(value) : value;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/**
 * Parses a calendar day in the device's local timezone.
 *
 * @param value A candidate day in `YYYY-MM-DD` format.
 * @returns A Date for the local day, or `null` if the day is invalid.
 */
export function fromISODate(value: string): Date | null {
    if (!CALENDAR_DAY_PATTERN.test(value)) {
        return null;
    }

    const [yearText, monthText, dayText] = value.split('-');
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/**
 * Checks an ISO-8601 date-time with an explicit timezone offset.
 *
 * @param value A candidate date-time.
 * @returns Whether the format includes `Z` or a numeric offset and can be parsed as a Date.
 */
export function isValidISODateTime(value: string): boolean {
    return ISO_DATE_TIME_PATTERN.test(value) && !Number.isNaN(new Date(value).getTime());
}

/**
 * Converts a date to midnight of its local calendar day.
 *
 * @param date A valid date; it is not mutated.
 * @returns A new Date at local `00:00:00.000`.
 */
export function startOfDay(date: Date): Date {
    const startOfDay = new Date(date.getTime());
    startOfDay.setHours(0, 0, 0, 0);

    return startOfDay;
}

/**
 * Converts Date to the end of a day.
 *
 * @param date A valid Date in the local day to convert; it is not mutated.
 * @returns Date with `23:59:59.999` time.
 */
export function endOfDay(date: Date): Date {
    const endOfDay = new Date(date.getTime());
    endOfDay.setHours(23, 59, 59, 999);

    return endOfDay;
}

/**
 * Compares exact moments against inclusive bounds with millisecond precision.
 *
 * @param date A Date, ISO date-time with a timezone, or `YYYY-MM-DD` interpreted as midnight UTC.
 * @param range Bounds in the same formats; null leaves a bound open.
 * @returns Whether the moment is within the range; invalid inputs return false.
 */
export function isDateInRange(date: Date | string, range: DateRange): boolean {
    const time = toTimestampMs(date);
    const from = range.from === null ? null : toTimestampMs(range.from);
    const to = range.to === null ? null : toTimestampMs(range.to);

    if (Number.isNaN(time) || Number.isNaN(from) || Number.isNaN(to)) {
        return false;
    }

    return (from === null || time >= from) && (to === null || time <= to);
}

/** Rejects impossible calendar dates that Date.parse would silently roll over. */
function toTimestampMs(value: Date | string): number {
    if (typeof value !== 'string') {
        return value.getTime();
    }

    if (!CALENDAR_DAY_PATTERN.test(value) && !ISO_DATE_TIME_PATTERN.test(value)) {
        return NaN;
    }

    const day = value.slice(0, 10);
    const utcDay = new Date(`${day}T00:00:00Z`);
    if (Number.isNaN(utcDay.getTime()) || utcDay.toISOString().slice(0, 10) !== day) {
        return NaN;
    }

    return Date.parse(value);
}
