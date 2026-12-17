---
id: domain.import-export
status: draft
applies: [web, server, dto]
implementation: none
---

# Import and export

## Problem Statement

People need to take the financial space with them and bring an existing file in. A bad row should be visible before it is written, and a file should not invent records the product does not have.

## Solution

Export writes the records the space actually has. Import validates a JSON or CSV file, shows a preview with errors and duplicates, and applies it in one transaction unless the member explicitly chooses a partial apply.

## User Stories

1. As a member of the financial space, I want to export our accounts, operations, and categories, so that I have a copy of the financial space outside the application.
2. As a member of the financial space, I want the export to include savings goals and debts when those records exist, so that the file matches the space rather than a fixed checklist.
3. As a member of the financial space, I want my preferences in the export, so that language, theme, and account order are not lost.
4. As a member of the financial space, I want the file to contain only records the product has, so that an export does not invent budgets.
5. As a member of the financial space, I want to bring in a JSON or CSV file, so that I can load a financial space I already have.
6. As a member of the financial space, I want the file validated before anything is written, so that a bad row is not half-imported.
7. As a member of the financial space, I want a preview of what would be written, including errors and duplicates, so that I can decide before it is applied.
8. As a member of the financial space, I want a successful import applied in one transaction, so that a failure does not leave a partial financial space.
9. As a member of the financial space, I want a partial apply only when I explicitly choose it, so that the default is all-or-nothing.

## Implementation Decisions

- Import is validation, then preview, then errors and duplicates, then apply in one transaction. A partial apply happens only when the member explicitly chooses it.
- Export includes accounts, transactions, categories, savings goals and debts when those features exist, and preferences. It does not invent a budget entity.
- Amounts in the file follow the decimal money contract.

## Testing Decisions

Nothing is built. A future test should assert that an invalid file writes nothing, that a valid file writes the previewed records, and that a duplicate is reported rather than silently doubled. The test looks at the resulting financial space, not at the parser's private steps.

## Out of Scope

- Budgets in the file format.
- A partial import as the default.

## Links

- [`contracts.md`](./contracts.md)
- [`money.md`](./money.md)
