/** Body for `DELETE /categories/:id` (optimistic concurrency). */
export interface DeleteCategoryRequest {
    readonly version: number;
}
