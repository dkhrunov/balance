# ADR-0016: Transaction date as a UTC instant

- **Status:** Accepted
- **Date:** 2026-12-22

A calendar day has no single UTC moment, and one application timezone makes "today" the same for every member of the space. People in different zones need their own today, and the server still has to reject a future operation without trusting a timezone field.

A **Transaction date** is the moment the operation occupies on the timeline, stored as `timestamptz` and sent as an ISO-8601 UTC instant. On creation and when the calendar day changes in a correction, the form converts midnight (`00:00:00.000`) of the chosen day in the device timezone to UTC with `Date.prototype.toISOString()`. The default day on creation is the device's today and follows the same rule. A correction always sends the full operation; when the date was not changed, the web sends the stored instant again. The server rejects an instant more than 60 seconds ahead of its own `now()`. The web shows the calendar day of that instant in the current device zone. Analytics periods are half-open UTC bounds of those local days. The chart is cut into 24-hour buckets from `from`, and the client labels the day and rolls days up into months.

## Considered Options

- One `APP_TIMEZONE` for the space. One shared "today", and a member in another zone is bound by someone else's calendar.
- The client sends an IANA zone and the server computes today. The zone is an extra field on every dated request, and a calendar day still has to be compared inside that zone.
- Reject a future date only in the form. A direct API request can store tomorrow.
- Keep `transactionDate` as `YYYY-MM-DD`. The server cannot tell whether that day has started for the author without a zone.

## Consequences

The same instant can appear as different calendar days for two members. Both transfer legs share one instant. Existing rows migrate from a date to midnight UTC of that date. Direct API requests may still supply any past instant. A future instant already stored stays in the balance and stays outside a chart that ends at the next local midnight. All-time charts start at local midnight of 1 January 2000. In a zone that shifts clocks, a 24-hour bucket drifts by the length of that shift; Russian zones do not shift. `APP_TIMEZONE` is no longer the source of today.
