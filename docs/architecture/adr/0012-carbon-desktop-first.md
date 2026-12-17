# ADR-0012: Carbon desktop-first UI

- **Status:** Accepted
- **Date:** 2026-11-02

The interface needs a predictable system instead of a design system of our own, and the layout we accept is a wide desktop screen.

The UI is IBM Carbon, including charts when analytics needs them. Styles are SCSS modules, and Carbon is pulled in through its SCSS entry. Acceptance is the Carbon `lg+` viewport: side navigation, data tables, and forms. Before a UI change, the Carbon foundations, components, and patterns are checked, including the Carbon docs available to the agent.

## Considered Options

- A custom UI kit, or Tailwind alone. That duplicates Carbon and drops its accessibility and tokens.

## Consequences

One visual and accessibility language, and less custom CSS, with a clear viewport for what "done" means. When Carbon does not compose the way we want, the answer is a different composition, not a fight with its internal classes.
