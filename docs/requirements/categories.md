---
id: domain.categories
status: active
applies: [web, server, dto]
implementation: partial
---

# Categories

## Problem Statement

Income and expenses need a shared vocabulary. A category has to stay the same kind it was created as, and stay recognizable by its name and icon.

## Solution

The space has separate income categories and expense categories. Any member can create, rename, and withdraw them. Each has a name and an icon. The kind is chosen once. Withdrawing a category hides it from new operations. Existing operations keep their `categoryId` and are not deleted with the category.

## User Stories

1. As a member of the financial space, I want income categories and expense categories kept apart, so that I pick a category that matches the operation I am recording.
2. As a member of the financial space, I want to create a category with a name and an icon, so that I can tell it apart in a list and next to an operation.
3. As a member of the financial space, I want a new category to start from a default icon when I do not choose one, so that it is still visible.
4. As a member of the financial space, I want the kind to be chosen only when I create the category, so that an income category cannot later become an expense category.
5. As a member of the financial space, I want to rename a category and change its icon, so that the label can improve without a new category.
6. As a member of the financial space, I want a name of 1 to 120 characters, so that an empty or huge name is refused.
7. As a member of the financial space, I want every member to see and change every category, so that the vocabulary is shared.
8. As a member of the financial space, I want two categories to share an icon, so that the icon is not a secret code for the kind.
9. As a member of the financial space, I want the icon drawn the same way in the category list, in the operation form, and on the operation row, next to the name, so that I recognize the category in each place.
10. As a member of the financial space, I want an unknown stored icon to display as the default icon without rewriting the saved name, so that a future icon set does not destroy the value.
11. As a member of the financial space, I want to withdraw a category that operations already use, so that we can retire a label without deleting those operations.
12. As a member of the financial space, I want a withdrawn category to leave the active list and to be unavailable for a new operation, so that we stop using it.
13. As a member of the financial space, I want an empty income or expense list to tell me to add one, so that a fresh space is understandable.
14. As a member of the financial space, I want a failed load or save to be visible, and a conflicting edit to be rejected, so that two of us do not silently overwrite a rename.

## Implementation Decisions

- Kind is `INCOME` or `EXPENSE`, set only on create. Update accepts name and icon, not kind.
- Name is 1–120 characters after trim.
- Categories are shared and have no owner. Any authenticated member can create, read, update, and withdraw any category.
- Withdrawal is a soft delete (`deletedAt`) with `version`. Transactions keep `categoryId`. A withdrawn category leaves the active list and cannot be selected for a new operation. Transactions are not deleted with the category. Active category queries do not return withdrawn rows.
- `icon` is required text: a Carbon icon export name such as `Wallet` or `ShoppingCart`, not a URL, an SVG, or an emoji. Length is 1–64 characters. Surrounding spaces are not trimmed; the name is compared as given.
- On create, a missing icon is stored as `Wallet`. On update, the icon arrives with the name and `version`.
- The server does not check the name against the icon catalog. The catalog lives on the web: the picker offers a fixed set, and the list draws from that same set. An unknown name is stored. The web draws `Wallet` in its place and does not replace the saved value.
- An icon does not encode kind. Two categories of one kind may share an icon.
- The icon is shown in the settings list, in the category picker on an operation, and on the operation row, next to the name.
- Contract: `@balance/dto/categories`.
- The web lists, creates, and edits categories on the settings screen, income and expense separately, with empty, loading, and error states. The create form includes kind. The edit form does not. Both include name and icon.
- Update rejects a kind change. Soft delete does not count referencing transactions. Icon validation is length.

## Testing Decisions

Tests check kind immutability, name length, icon length, the default `Wallet`, and withdraw-with-history: the category leaves the active list, transactions keep `categoryId`, and a new operation cannot select it. A good test uses the API result and the error code `CATEGORY_VALIDATION_FAILED`, not the picker implementation. Prior art is the categories API tests.

## Out of Scope

- A snapshot of the icon copied onto the transaction row.
- Reading the name or icon of a withdrawn category back through the active list or through the operation. The operation keeps `categoryId` only.

## Links

- [`transactions.md`](./transactions.md)
- [`ERD.md`](./ERD.md)
