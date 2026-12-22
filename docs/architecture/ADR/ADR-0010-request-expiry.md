# ADR-0010 — Scheduled Expiry Job (SUPERSEDED — retired)

| Field | Value |
|---|---|
| ADR ID | ADR-0010 |
| Title | Scheduled Expiry Job with Write-Time Guard |
| Status | **Superseded** (retired) |
| Date | 2026-12-22 |
| Superseded by | Stage 2.1 re-baselining (assignment alignment) |
| Related documents | `../ARCHITECTURE.md` §18; `ADR/README.md` |

## Retirement notice

This ADR is **retired and no longer an active design decision**. It was written against the superseded v1.0 product model that defined a `neededBy`-based `OPEN → EXPIRED` request lifecycle.

The official assignment defines **no** request expiry and **no** time-based automatic status transition. This is confirmed in `SRS.md` **FR-052**: *"no expiry or time-based automatic status transition is defined by the assignment."* The donation request lifecycle is exactly `pending`, `inprogress`, `done`, `canceled`.

As a result, the scheduled expiry job, the `EXPIRED` status, the `neededBy` field and its write/read guards, the expiry index, and the expiry-notification behavior are all removed from the architecture. No background job or scheduler is part of the Stage 2.1 target architecture.

This record is retained for history only and must not be referenced as an active decision by any other document.

## Original context (historical, superseded)

The following was the original decision, now invalid for the assignment-aligned baseline:

> Use an idempotent scheduled expiry job plus write-time/read-time guards to transition `OPEN` requests past `neededBy` to `EXPIRED`, close active responses, and notify affected donors.

This no longer applies.
