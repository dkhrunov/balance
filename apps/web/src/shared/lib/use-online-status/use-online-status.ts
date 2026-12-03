import { useSyncExternalStore } from 'react';

function subscribe(onStoreChange: () => void): () => void {
    window.addEventListener('online', onStoreChange, { passive: true });
    window.addEventListener('offline', onStoreChange, { passive: true });

    return () => {
        window.removeEventListener('online', onStoreChange);
        window.removeEventListener('offline', onStoreChange);
    };
}

function getSnapshot(): boolean {
    return navigator.onLine;
}

function getServerSnapshot(): boolean {
    return true;
}

/** Whether the browser currently reports a network connection. */
export function useOnlineStatus(): boolean {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
