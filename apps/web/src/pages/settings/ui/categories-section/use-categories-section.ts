import { useState } from 'react';
import { Category, CategoryType } from '@balance/dto/categories';
import { useCategories } from '../../../../entities/category';
import { LoadState } from '../../../../shared/lib/load-state';

export type UseCategoriesSectionResult = {
    readonly income: readonly Category[];
    readonly expense: readonly Category[];
    readonly loadState: LoadState;
    readonly loadError: string | null;
    readonly formOpen: boolean;
    readonly creating: Pick<Category, 'type'> | null;
    readonly editing: Category | null;
    readonly deleting: Category | null;
    readonly reload: () => Promise<void>;
    readonly openCreate: (type: CategoryType) => void;
    readonly openEdit: (category: Category) => void;
    readonly closeForm: () => void;
    readonly openDelete: (category: Category) => void;
    readonly closeDelete: () => void;
};

/**
 * Categories settings UI state: which modal is open.
 */
export function useCategoriesSection(): UseCategoriesSectionResult {
    const { income, expense, loadState, loadError, reloadCategories } = useCategories();
    const [formOpen, setFormOpen] = useState(false);
    const [creating, setCreating] = useState<Pick<Category, 'type'> | null>(null);
    const [editing, setEditing] = useState<Category | null>(null);
    const [deleting, setDeleting] = useState<Category | null>(null);

    const reload = () => reloadCategories();

    const openCreate = (type: CategoryType) => {
        setEditing(null);
        setCreating({ type });
        setFormOpen(true);
    };

    const openEdit = (category: Category) => {
        setCreating(null);
        setEditing(category);
        setFormOpen(true);
    };

    const closeForm = () => setFormOpen(false);

    const openDelete = (category: Category) => setDeleting(category);

    const closeDelete = () => setDeleting(null);

    return {
        income: income,
        expense: expense,
        loadState: loadState,
        loadError: loadError,
        formOpen,
        creating,
        editing,
        deleting,
        reload,
        openCreate,
        openEdit,
        closeForm,
        openDelete,
        closeDelete,
    };
}
