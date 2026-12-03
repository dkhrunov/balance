import { useSyncExternalStore } from 'react';
import { breakpoints } from '@carbon/layout';

const IS_DESKTOP = `(min-width: ${breakpoints.lg.width})`;

function subscribe(onStoreChange: () => void): () => void {
    const mediaQueryList = window.matchMedia(IS_DESKTOP);
    mediaQueryList.addEventListener('change', onStoreChange);

    return () => mediaQueryList.removeEventListener('change', onStoreChange);
}

function getSnapshot(): boolean {
    return window.matchMedia(IS_DESKTOP).matches;
}

function getServerSnapshot(): boolean {
    return true;
}

/** Whether the viewport matches Carbon `lg` and up (desktop). */
export function useIsDesktop(): boolean {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
