import { toISOTimestamp } from '@balance/date';
import { Category } from '@balance/dto/categories';
import { CategoryModel } from '../models/category.model';

/**
 * Maps an application category model to the public wire contract.
 *
 * @param category Application-layer category.
 * @returns Contract `Category` response.
 */
export function toCategoryResponse(category: CategoryModel): Category {
    return {
        id: category.id,
        type: category.type,
        name: category.name,
        icon: category.icon,
        version: category.version,
        createdBy: category.createdBy,
        updatedBy: category.updatedBy,
        deletedBy: category.deletedBy,
        createdAt: toISOTimestamp(category.createdAt),
        updatedAt: toISOTimestamp(category.updatedAt),
        deletedAt: category.deletedAt ? toISOTimestamp(category.deletedAt) : null,
    };
}
