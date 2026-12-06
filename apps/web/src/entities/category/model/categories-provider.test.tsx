import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Category } from '@balance/dto/categories';
import { ReactNode } from 'react';
import { vi } from 'vitest';
import { CategoriesProvider, useCategories } from './categories-provider';

const api = vi.hoisted(() => ({
    queryCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
}));

vi.mock('../../../shared/api', () => ({
    CategoriesApi: {
        queryCategories: () => api.queryCategories(),
        createCategory: (request: unknown) => api.createCategory(request),
        updateCategory: (categoryId: string, request: unknown) => api.updateCategory(categoryId, request),
        deleteCategory: (categoryId: string, request: unknown) => api.deleteCategory(categoryId, request),
    },
}));

vi.mock('../../../shared/auth', () => ({
    useAuth: () => ({ status: 'authenticated' }),
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

function category(overrides: Partial<Category> = {}): Category {
    return {
        id: 'c1',
        type: 'EXPENSE',
        name: 'Food',
        icon: 'Restaurant',
        version: 1,
        createdBy: 'user',
        updatedBy: 'user',
        deletedBy: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
        ...overrides,
    };
}

function Probe(): ReactNode {
    const catalog = useCategories();

    return (
        <div>
            <p>
                {catalog.loadState}:
                {catalog.categories.map((item) => `${item.id}:${item.name}:${item.version}`).join(',')}
            </p>
            <button
                type="button"
                onClick={() => {
                    void catalog
                        .createCategory({ name: 'Taxi', type: 'EXPENSE', icon: 'Car' })
                        .catch(() => undefined);
                }}
            >
                create
            </button>
            <button
                type="button"
                onClick={() => {
                    void catalog
                        .updateCategory('c1', { name: 'Groceries', icon: 'Restaurant', version: 1 })
                        .catch(() => undefined);
                }}
            >
                update
            </button>
            <button
                type="button"
                onClick={() => {
                    void catalog.deleteCategory('c1', { version: 1 }).catch(() => undefined);
                }}
            >
                delete
            </button>
        </div>
    );
}

describe('CategoriesProvider writes', () => {
    const food = category();

    beforeEach(() => {
        api.queryCategories.mockReset();
        api.createCategory.mockReset();
        api.updateCategory.mockReset();
        api.deleteCategory.mockReset();
        api.queryCategories.mockResolvedValue({ items: [food] });
    });

    async function renderReady(): Promise<void> {
        render(
            <CategoriesProvider>
                <Probe />
            </CategoriesProvider>,
        );

        await waitFor(() => {
            expect(screen.getByText('ready:c1:Food:1')).toBeInTheDocument();
        });
    }

    it('appends a category after create succeeds', async () => {
        api.createCategory.mockResolvedValue(category({ id: 'c2', name: 'Taxi', icon: 'Car' }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'create' }));

        await waitFor(() => {
            expect(screen.getByText('ready:c1:Food:1,c2:Taxi:1')).toBeInTheDocument();
        });
    });

    it('replaces a category after update succeeds', async () => {
        api.updateCategory.mockResolvedValue(category({ name: 'Groceries', version: 2 }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'update' }));

        await waitFor(() => {
            expect(screen.getByText('ready:c1:Groceries:2')).toBeInTheDocument();
        });
    });

    it('drops a category after delete succeeds', async () => {
        api.deleteCategory.mockResolvedValue(category({ deletedAt: '2026-01-02T00:00:00.000Z', deletedBy: 'user' }));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'delete' }));

        await waitFor(() => {
            expect(screen.getByText('ready:')).toBeInTheDocument();
        });
    });

    it('leaves the catalog unchanged when create fails', async () => {
        api.createCategory.mockRejectedValue(new Error('nope'));

        await renderReady();
        fireEvent.click(screen.getByRole('button', { name: 'create' }));

        await waitFor(() => {
            expect(api.createCategory).toHaveBeenCalled();
        });
        expect(screen.getByText('ready:c1:Food:1')).toBeInTheDocument();
    });
});
