import { CurrencyItem } from '@balance/dto/currencies';
import { CURRENCIES_STORAGE_KEY, CurrenciesCache, persistCurrencies, readCurrencies } from './currency';

const EMPTY_ITEMS: readonly CurrencyItem[] = [];

let snapshot: readonly CurrencyItem[] = EMPTY_ITEMS;
let snapshotRaw: string | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
    try {
        return localStorage.getItem(CURRENCIES_STORAGE_KEY);
    } catch {
        return null;
    }
}

/**
 * Returns the cached currency rows.
 * The reference stays the same until storage changes, which is what
 * `useSyncExternalStore` uses to skip a re-render.
 */
export function getCurrenciesSnapshot(): readonly CurrencyItem[] {
    const raw = readRaw();

    if (raw !== snapshotRaw) {
        snapshotRaw = raw;
        snapshot = readCurrencies()?.items ?? EMPTY_ITEMS;
    }

    return snapshot;
}

/** Empty snapshot for a server render. The browser reads storage in {@link getCurrenciesSnapshot}. */
export function getServerCurrenciesSnapshot(): readonly CurrencyItem[] {
    return EMPTY_ITEMS;
}

/**
 * Subscribes to other-tab `storage` updates.
 * Same-tab writes go through {@link commitCurrencies}, because `storage` does not fire there.
 *
 * @param listener Called after the cache may have changed.
 */
export function subscribeCurrencies(listener: () => void): () => void {
    listeners.add(listener);

    const onStorage = (event: StorageEvent) => {
        if (event.key !== CURRENCIES_STORAGE_KEY) {
            return;
        }

        listener();
    };

    window.addEventListener('storage', onStorage);

    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
    };
}

/**
 * Persists `cache` and notifies same-tab subscribers.
 * Storage failures still publish `cache.items` for the current tab.
 *
 * @param cache Versioned currency list to store.
 */
export function commitCurrencies(cache: CurrenciesCache): void {
    persistCurrencies(cache);
    snapshotRaw = readRaw();
    snapshot = cache.items;

    for (const listener of listeners) {
        listener();
    }
}
