import { useSyncExternalStore } from 'react';
import { usePreferences } from '../preferences';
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
 * Returns the theme currently in effect for UI that needs a concrete light/dark choice.
 * When preference is `system`, follows `prefers-color-scheme` and updates on OS changes.
 * Requires {@link PreferencesProvider}.
 */
export function useActiveTheme(): ActiveTheme {
    const { theme } = usePreferences();
    const systemPrefersDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    return resolveActiveTheme(theme, systemPrefersDark);
}
