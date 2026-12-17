---
id: cross.theme
status: active
applies: [web]
implementation: done
verified_at: 2026-11-07
---

# Theme

## Problem Statement

People read the same financial space in different lighting, and one of them may want the screen to follow the operating system. A second palette next to the design system would make the same screen look like two products.

## Solution

The appearance is light, dark, or system, using Carbon's own themes. System follows the operating system and updates when the operating system changes. The choice is saved with the person's preferences. A local copy may paint the first screen.

## User Stories

1. As a member of the financial space, I want a light appearance, so that I can read the financial space on a bright screen.
2. As a member of the financial space, I want a dark appearance, so that I can read it in low light.
3. As a member of the financial space, I want the appearance to follow my operating system, so that I do not set it twice.
4. As a member of the financial space, I want a system choice to change when the operating system changes, so that an automatic night mode is picked up without another click.
5. As a member of the financial space, I want system to be the starting choice, so that a new person is not forced into light or dark.
6. As a member of the financial space, I want to switch appearance while I am in the application, so that I can change it without hunting through settings, and also find the same choice on the settings screen.
7. As a member of the financial space, I want the choice saved on the server, so that another browser opens in the same appearance.
8. As a member of the financial space, I want the first paint to use a local copy when I have one, so that the screen does not flash the wrong theme.

## Implementation Decisions

- Values are `light`, `dark`, and `system`. The default is `system`.
- The themes are Carbon's own (white / g10 / g90 / g100). There is no parallel palette.
- `system` maps to the operating system's light or dark appearance and reacts when that appearance changes.
- A local cache for first paint is allowed. Persistence is [`users-preferences.md`](./users-preferences.md).
- The switch is available in the application shell and on the settings screen.

## Testing Decisions

Tests check that the stored preference is one of the three values, that `system` resolves from the operating system's appearance, and that a change of that appearance updates a `system` choice. They do not assert Carbon's internal class names.

## Out of Scope

- A custom palette beside Carbon.
- Per-account or per-operation colors as a theme.

## Links

- ADR-0012
- [`i18n.md`](./i18n.md)
- [`users-preferences.md`](./users-preferences.md)
