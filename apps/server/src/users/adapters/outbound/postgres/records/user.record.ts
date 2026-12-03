/** Persistence row shape for the `users` table. */
export type UserRecord = {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
    readonly passwordHash: string;
    readonly defaultCurrencyCode: string;
    readonly createdAt: Date;
};

/** Persistence row shape for user preference columns. */
export type UserPreferencesRecord = {
    readonly locale: string;
    readonly theme: string;
    readonly accountOrder: string[];
};
