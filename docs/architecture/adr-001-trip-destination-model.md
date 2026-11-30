# ADR-001 | Model trips and destinations as separate entities

> **Status:** Proposed · **Scope:** Data model / product architecture · **Implementation:** Not started

## Decision at a glance

A trip is a journey that can contain **one or more ordered destinations**. The proposed next model separates `trips` from `destinations`, connected by a foreign key. Keep authentication, owner-scoped access and existing trip records intact during the eventual migration.

```mermaid
erDiagram
  TRIPS ||--|{ DESTINATIONS : "contains"
  TRIPS {
    uuid id PK
    uuid user_id FK
    text name
    date start_date
    date end_date
    decimal budget
    text currency
  }
  DESTINATIONS {
    uuid id PK
    uuid trip_id FK
    text city
    text country
    integer position
    date arrival_date
    date departure_date
  }
```

**Example:** Trip *Balkans 2027* → Belgrade → Sarajevo → Tirana. This diagram is **conceptual**; proposed fields are not necessarily present in the current database.

## Product problem

Go Nomad currently stores a single `destination` value on each row in `trips`. A remote worker may plan a journey across several cities and countries, with different dates and eventually different accommodation, schedules and budgets. The application needs a coherent trip-level view alongside destination-level planning.

Support for dozens of stops is an *architectural consideration*, **not a validated MVP requirement**. No advanced scaling UI or functionality is authorized by this ADR.

## Options considered

| Option | Upside | Cost / limitation |
|---|---|---|
| A. Destination list embedded in `trips` (e.g. JSON) | Fewer tables and simpler early writes | Harder per-destination querying, validation, ordering and future references |
| **B. Separate `destinations` table** | Clear identity, 1:N relation, individual dates and future destination-level features | Additional joins, RLS policy, migration and CRUD changes |

## Proposed decision

Choose **B**, subject to migration and security review. Each destination has a stable ID and belongs to exactly one trip. A trip may have many destinations, ordered explicitly. Destinations have arrival/departure dates within the trip period; gaps between destinations are allowed. Transport and timezone rules are out of scope.

### Deletion behavior

- Deleting a **trip** should delete its owned destinations as one operation; propose a `destinations.trip_id → trips.id ON DELETE CASCADE` foreign key.
- Deleting **one destination** must preserve its trip and other destinations.
- Ask for explicit confirmation before permanent deletion, explaining the affected data. Do **not** make people delete each destination individually.
- Shared reference data (e.g. an independent global places catalog) must **not** be deleted by cascading a trip.
- Both operations require verified ownership. Database RLS and foreign-key behavior must be assessed independently.

## Consequences and safeguards

**Benefits:** clearer product hierarchy, per-city planning, better future queries and independent destination updates.

**Costs:** schema and form migrations; changing read/write operations; more authorization tests and attention to transactional behavior.

**Migration principle:** do not drop `trips.destination` or change production data in the first increment. First audit the actual schema and constraints; plan an additive table plus backfill of one destination per existing trip; verify counts and access boundaries; update the application incrementally; only then consider deprecating the legacy field.

**Key validation questions:**
1. How often do target users plan multi-city journeys, and how many stops do they usually include?
2. Should the trip period be entered independently or derived from its stops?
3. What should happen when a destination's dates or position change?
4. Which existing fields belong at trip level versus destination level?

## Review and implementation gates

- [ ] Product and engineering review of model and migration trade-offs
- [ ] Verify actual database constraints and RLS policies before writing migration SQL
- [ ] Define how existing trip CRUD remains usable throughout rollout
- [ ] Write migration/backfill and rollback approach; test on nonproduction data
- [ ] Verify 1:N reads, owner isolation, destination deletion and trip cascade
- [ ] Validate UI with real travelers before expanding destination-specific features

## Related navigation decisions

- Public landing page is separate from the internal app Home.
- Guest mode uses fictional read-only trip data without anonymous database writes.
- Internal app Home → trip overview → destination details.
- A trip has contextual tabs; users can switch destinations in sequence.
- This ADR **does not authorize** code, database or production deployment changes.

---

*This is a product/engineering decision proposal, not a claim that the new schema is implemented.*
