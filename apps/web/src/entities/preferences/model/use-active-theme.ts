import { ActiveTheme, useResolvedTheme } from '../../../shared/theme';
import { usePreferences } from './preferences-provider';

/**
 * Returns the light/dark appearance currently in effect.
 * When the preference is `system`, follows `prefers-color-scheme` and updates on OS changes.
 * Requires {@link PreferencesProvider}.
 */
export function useActiveTheme(): ActiveTheme {
    const { theme } = usePreferences();

    return useResolvedTheme(theme);
}
