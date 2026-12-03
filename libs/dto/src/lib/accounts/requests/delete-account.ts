/** Body for `DELETE /accounts/:id` (optimistic concurrency). */
export interface DeleteAccountRequest {
    readonly version: number;
}
