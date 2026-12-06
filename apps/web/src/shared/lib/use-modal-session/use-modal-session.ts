import { useState } from 'react';

/**
 * Detects a new open of a modal that stays mounted.
 *
 * Call during render. The first mount keeps the caller's `useState` initializers.
 * The result is `true` when `open` becomes true, or when `modalId` changes while
 * the modal is open. In that same render, set field state from the current props.
 * Closing updates the remembered identity and returns `false`, so fields stay
 * until the next open.
 *
 * @param open Whether the modal is open.
 * @param modalId Identity of the record or create-mode shown in the modal.
 * @returns Whether the caller should fill fields from the current props.
 */
export function useModalSession(open: boolean, modalId: string): boolean {
    const [previous, setPrevious] = useState({ open, modalId });

    const isChanged = open && (previous.open !== open || previous.modalId !== modalId);
    const isClosed = !open && previous.open;

    if (isChanged || isClosed) {
        setPrevious({ open, modalId });
    }

    return isChanged;
}
