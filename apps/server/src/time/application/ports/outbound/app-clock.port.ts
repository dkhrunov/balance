/**
 * Calendar clock for the single financial space.
 */
export interface IAppClock {
    /**
     * Current calendar date in the application time zone.
     * The date follows the application time zone, not UTC and not the client clock.
     *
     * @returns `YYYY-MM-DD`.
     */
    today(): string;
}

/** Nest token for {@link IAppClock}. */
export const APP_CLOCK = Symbol('APP_CLOCK');
