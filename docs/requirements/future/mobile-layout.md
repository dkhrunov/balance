---
id: future.mobile
status: draft
applies: [web]
implementation: none
---

# Mobile and tablet layout

## Problem Statement

The product is accepted on a wide desktop screen. A narrow layout is a later question, and building it during the desktop work would spend the time the desktop financial space still needs.

## Solution

Decide whether a real phone and tablet layout is needed only after the desktop product is usable. If it is built, the desktop layout stays intact.

## User Stories

1. As a member of the financial space, I want the desktop layout to stay the one we accept, so that a later narrow layout does not rearrange the screen I already use.
2. As a member of the financial space, I want a phone or tablet layout only after the desktop financial space is usable, so that narrow-screen navigation is not built instead of the accounts and operations.
3. As a member of the financial space, I want a future narrow layout, if we build one, to keep the same accounts, operations, and rules, so that the phone is another window on the same financial space.

## Implementation Decisions

- A narrow layout is not a deliverable of the desktop product.
- Phone information architecture and a bottom navigation bar are not part of the current work.
- If a narrow layout is built later, it must not regress the desktop layout.

## Testing Decisions

There is nothing to test until a layout exists. A future check would be that the desktop width still presents the accepted layout after the narrow layout is added.

## Out of Scope

- Building a phone or tablet layout now.
- Changing desktop navigation to suit a narrow screen.

## Links

- [`../principles.md`](../principles.md)
- ADR-0012
