# ADR-0006: One financial space

- **Status:** Accepted
- **Date:** 2026-11-02

This is one financial space for a person or a household: several people, one shared set of accounts. The question was whether to add multi-tenant spaces and account ownership now.

There is one financial space and one to many people. Accounts, categories, and balances are shared. Nothing on an account says who owns it or who is a member of it. Operations record who created them. Any signed-in member can change the shared data, subject to authentication and concurrency. `Space`, a space switcher, and `AccountMember` are not built ahead of need. Several spaces would be a new product decision.

## Considered Options

- A space per person, with sharing on top. Authorization and the data model get complicated before the product needs them.
- Account ownership or an access-control list. That contradicts the agreement that who uses which account is social, not a permission row.

## Consequences

Authorization and the schema stay small, and attribution answers "who entered this" without making accounts owned. A later multi-space product would have to migrate the model. That cost is accepted.
