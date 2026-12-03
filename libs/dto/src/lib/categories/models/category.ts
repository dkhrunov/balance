import { CategoryIcon } from './category-icon';
import { CategoryType } from './category-type';

/** Income or expense category in the single app space (no per-user ownership). */
export interface Category {
    readonly id: string;
    readonly type: CategoryType;
    readonly name: string;
    readonly icon: CategoryIcon;
    readonly version: number;
    readonly createdBy: string;
    readonly updatedBy: string;
    readonly deletedBy: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly deletedAt: string | null;
}
