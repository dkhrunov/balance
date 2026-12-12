import { useSyncExternalStore } from 'react';
import { Theme } from '@balance/dto/users';
import { ActiveTheme, resolveActiveTheme } from './theme';

const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribe(onStoreChange: () => void): () => void {
    const media = window.matchMedia(SYSTEM_DARK_QUERY);
    media.addEventListener('change', onStoreChange);

    return () => media.removeEventListener('change', onStoreChange);
}

function getSnapshot(): boolean {
    return window.matchMedia(SYSTEM_DARK_QUERY).matches;
}

function getServerSnapshot(): boolean {
    return false;
}

/**
 * Resolves a theme preference to the light/dark appearance currently in effect.
 * When `theme` is `system`, follows `prefers-color-scheme` and updates on OS changes.
 *
 * @param theme Theme preference to resolve.
 * @returns Concrete `light` or `dark` appearance.
 */
export function useResolvedTheme(theme: Theme): ActiveTheme {
    const systemPrefersDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    return resolveActiveTheme(theme, systemPrefersDark);
}
