import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IAppClock } from '../../application/ports/outbound/app-clock.port';

/**
 * Application clock: "today" is the calendar date in `APP_TIMEZONE`.
 * Construction throws when that variable is missing or not an IANA time zone,
 * so the server does not start.
 */
@Injectable()
export class SystemAppClock implements IAppClock {
    private readonly timeZone: string;

    public constructor(config: ConfigService) {
        this.timeZone = this.readAppTimeZone(config);
    }

    /**
     * Current calendar date in `APP_TIMEZONE`.
     *
     * @returns `YYYY-MM-DD`.
     */
    public today(): string {
        return this.isoDateInTimeZone(new Date(), this.timeZone);
    }

    /** Read the application time zone from the configuration. */
    private readAppTimeZone(config: ConfigService): string {
        const raw = config.get<string>('APP_TIMEZONE');
        const timeZone = typeof raw === 'string' ? raw.trim() : '';

        if (timeZone.length === 0) {
            throw new Error('APP_TIMEZONE is required');
        }

        if (!this.isValidIanaTimeZone(timeZone)) {
            throw new Error(`APP_TIMEZONE must be a valid IANA time zone, got "${timeZone}"`);
        }

        return timeZone;
    }

    /** Calendar date of an instant in a time zone, as `YYYY-MM-DD`. */
    private isoDateInTimeZone(instant: Date, timeZone: string): string {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(instant);
        const year = parts.find((part) => part.type === 'year')?.value;
        const month = parts.find((part) => part.type === 'month')?.value;
        const day = parts.find((part) => part.type === 'day')?.value;

        if (!year || !month || !day) {
            throw new Error(`Cannot format ${instant.toISOString()} in time zone ${timeZone}`);
        }

        return `${year}-${month}-${day}`;
    }

    /** Check if a time zone is a valid IANA time zone. */
    private isValidIanaTimeZone(timeZone: string): boolean {
        try {
            Intl.DateTimeFormat('en-US', { timeZone });
            return true;
        } catch {
            return false;
        }
    }
}
