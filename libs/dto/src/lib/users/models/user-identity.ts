/** Public user identity safe to expose to authenticated clients. */
export interface UserIdentity {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
    readonly defaultCurrencyCode: string;
    readonly createdAt: string;
}
