# ADR-0010: Correct via delete and create

- **Status:** Accepted
- **Date:** 2026-11-02

Changing the amount or the kind of a financial operation in place, while several people share one financial space, loses the history and disguises a mistake as a quiet edit.

A correction withdraws the original and creates a replacement. Critical financial fields are not silently edited in place. The member submits one correction. The server performs the withdrawal and the create in one database transaction, and the replacement is a new record. If a direct edit is ever allowed, it still carries `version` and is never last-write-wins.

## Considered Options

- Mutable ledger rows. A simpler "edit" and a worse audit, with worse conflicts.
- An explicit reversal plus a compensating entry every time. Stricter than this product needs. Withdraw and create is enough.

## Consequences

The original stays in the history as withdrawn, which matches the soft-delete rule and the balance formula. The member does not perform the two steps by hand; a failed correction leaves the original in place.
