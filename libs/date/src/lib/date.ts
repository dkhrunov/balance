const CALENDAR_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const ISO_TIMESTAMP_PATTERN =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/;

/** Inclusive date-time bounds; null means that the bound is open. */
export type DateRange = {
    readonly from: Date | string | null;
    readonly to: Date | string | null;
};

/**
 * Parses a calendar day in the local timezone.
 *
 * @param value Candidate day in `YYYY-MM-DD` format.
 * @returns A Date for local midnight, or null when the day is invalid.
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
 * Formats a date using local calendar fields.
 *
 * @param value A valid Date or ISO-8601 timestamp with a timezone offset.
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
 * Checks an ISO-8601 timestamp including its calendar and clock fields.
 * This validates the original string and does not reduce its precision.
 *
 * @param value Candidate timestamp with `Z` or a numeric offset.
 * @returns Whether value is a valid ISO-8601 timestamp.
 */
export function isValidISOTimestamp(value: string): boolean {
    const match = ISO_TIMESTAMP_PATTERN.exec(value);

    if (!match) {
        return false;
    }

    const [, yearText, monthText, dayText, hourText, minuteText, secondText, , , , offsetHourText, offsetMinuteText] =
        match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const hour = Number(hourText);
    const minute = Number(minuteText);
    const second = Number(secondText);
    const offsetHour = offsetHourText ? Number(offsetHourText) : 0;
    const offsetMinute = offsetMinuteText ? Number(offsetMinuteText) : 0;
    const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    return (
        month >= 1 &&
        month <= 12 &&
        day >= 1 &&
        day <= daysInMonth[month - 1] &&
        hour <= 23 &&
        minute <= 59 &&
        second <= 59 &&
        offsetHour <= 23 &&
        offsetMinute <= 59 &&
        !Number.isNaN(Date.parse(value))
    );
}

/**
 * Parses an ISO timestamp into a JavaScript Date without silently losing precision.
 * Fractional digits after milliseconds are allowed only when all are zero.
 *
 * @param value Candidate timestamp with `Z` or a numeric offset.
 * @returns The timestamp as a Date, or null when invalid or not representable without loss.
 */
export function fromISOTimestamp(value: string): Date | null {
    if (!isValidISOTimestamp(value)) {
        return null;
    }

    const fraction = ISO_TIMESTAMP_PATTERN.exec(value)?.[7];
    if (fraction !== undefined && fraction.length > 3 && /[1-9]/.test(fraction.slice(3))) {
        return null;
    }

    return new Date(value);
}

/**
 * Formats a Date as a canonical ISO-8601 UTC timestamp.
 *
 * @param date Valid Date to format.
 * @returns Timestamp with a `Z` suffix and millisecond precision.
 * @throws {RangeError} When `date` is invalid, matching `Date.prototype.toISOString`.
 */
export function toISOTimestamp(date: Date): string {
    return date.toISOString();
}

/**
 * Returns local midnight at the beginning of the date's month.
 *
 * @param date Date whose local month to use; it is not mutated.
 * @returns A new Date on day one at local `00:00:00.000`.
 */
export function startOfMonth(date: Date): Date {
    const start = new Date(date.getTime());
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    return start;
}

/**
 * Adds a calendar-day offset in local time while preserving the local time of day.
 *
 * @param date Date to offset; it is not mutated.
 * @param days Integer number of calendar days, positive or negative.
 * @returns A new Date with the offset applied.
 * @throws {RangeError} When `days` is not an integer.
 */
export function addDays(date: Date, days: number): Date {
    if (!Number.isInteger(days)) {
        throw new RangeError('Calendar-day offset must be an integer');
    }

    const result = new Date(date.getTime());
    result.setDate(result.getDate() + days);

    return result;
}

/**
 * Adds elapsed seconds to a date.
 *
 * @param date Date to offset; it is not mutated.
 * @param seconds Number of elapsed seconds to add.
 * @returns A new Date shifted by `seconds`.
 */
export function addSeconds(date: Date, seconds: number): Date {
    return new Date(date.getTime() + seconds * 1_000);
}

/**
 * Converts a date to midnight of its local calendar day.
 *
 * @param date Valid date; it is not mutated.
 * @returns A new Date at local `00:00:00.000`.
 */
export function startOfDay(date: Date): Date {
    const start = new Date(date.getTime());
    start.setHours(0, 0, 0, 0);

    return start;
}

/**
 * Converts a Date to the end of its local calendar day.
 *
 * @param date Valid date; it is not mutated.
 * @returns A new Date at local `23:59:59.999`.
 */
export function endOfDay(date: Date): Date {
    const end = new Date(date.getTime());
    end.setHours(23, 59, 59, 999);

    return end;
}

/**
 * Compares exact moments against inclusive bounds with millisecond precision.
 *
 * @param date Date, timestamp, or calendar day interpreted as midnight UTC.
 * @param range Bounds in the same formats; null leaves a bound open.
 * @returns Whether the moment is within range; invalid inputs return false.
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

/** Rejects impossible calendar days that Date.parse would silently roll over. */
function toTimestampMs(value: Date | string): number {
    if (typeof value !== 'string') {
        return value.getTime();
    }

    if (CALENDAR_DAY_PATTERN.test(value)) {
        const utcDay = new Date(`${value}T00:00:00Z`);
        return Number.isNaN(utcDay.getTime()) || utcDay.toISOString().slice(0, 10) !== value
            ? Number.NaN
            : utcDay.getTime();
    }

    return isValidISOTimestamp(value) ? Date.parse(value) : Number.NaN;
}

/** Whether a Gregorian calendar year contains February 29. */
function isLeapYear(year: number): boolean {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
