# ADR-001 | Separate trips, trip stops, and shared places

> **Status:** Proposed · **Scope:** Product/data architecture · **Implementation:** Not started · **Revision:** Adds shared place catalog after product-model review

## Decision at a glance

**Propose three distinct entities** for Go Nomad: `trips` (a user's journey), `trip_destinations` (one stop within that journey), and `places` (a shared catalog of locations). This replaces the earlier two-entity proposal in this ADR; it is **not** an implemented schema or authorization to migrate data.

The earlier proposal used `destinations` to mean a trip-specific stop. Product review clarified that Go Nomad also intends to reuse place-level knowledge across many travelers and trips, such as remote-work infrastructure, cost-of-living reference information, culture and visa-related guidance. A *place* and a *visit to a place* are different domain concepts.

```mermaid
erDiagram
  TRIPS ||--o{ TRIP_DESTINATIONS : "contains stops"
  PLACES ||--o{ TRIP_DESTINATIONS : "referenced by stops"
  TRIPS {
    uuid id PK
    uuid user_id FK
    text name
    date start_date
    date end_date
    decimal budget
    text currency
  }
  TRIP_DESTINATIONS {
    uuid id PK
    uuid trip_id FK
    uuid place_id FK
    integer position
    date arrival_date
    date departure_date
  }
  PLACES {
    uuid id PK
    text city
    text country
  }
```

**Illustrative only:** Trip *Balkans 2027* → stops in Belgrade, Sarajevo, Tirana; all three reference reusable catalog records. These proposed fields are **not** assertions about the current database.

## Product problem and intended capabilities

Today the app stores one `trips.destination` text value for a trip. Users need to plan multi-city journeys with dates, order, and eventually plans specific to each stop. Separately, the product vision includes reusable information *about the place itself*, available across journeys rather than duplicated inside every user's trip.

A small learning MVP should demonstrate these relationships with **three example places**, not seed a complete global catalog or implement all future destination intelligence. Serving dozens of stops or millions of users remains a hypothesis, not a validated capacity requirement.

### Entity responsibilities

| Entity | What it represents | Example | Ownership / lifecycle |
|---|---|---|---|
| `trips` | A user's entire journey | Balkans 2027; overall budget | Owned by one user |
| `trip_destinations` | A specific visit/stop on a trip | Sarajevo, arrival/departure dates, order | Owned indirectly through its trip; repeat visits to one place must be possible |
| `places` | A reusable geographic place | Sarajevo, Bosnia and Herzegovina | Shared catalog; exists independently from any trip |

**Important:** `position` (if adopted) means the stop's order **within its trip**. It is never a global ranking of the place. A stop's `trip_id` supplies the context; the same place can be position 1 in one trip and 4 in another. The user should not have to type numeric positions manually.

## Alternatives and trade-offs

| Option | Benefits | Costs / limitations |
|---|---|---|
| A. Store destinations as JSON/list inside `trips` | Fast initial implementation, fewer tables | Harder referential integrity, stop-level operations and querying; global place references less explicit |
| B. Two entities: `trips` + trip-owned `destinations` | Simple 1:N stop model; independent dates and edits | Each stop stores place details; later shared catalog requires another structural change |
| **C. Three entities: `trips` + `trip_destinations` + `places`** | Separates shared knowledge from per-trip state; reusable places; stop-specific dates and sequence; clearer foundation for future features | Additional table, foreign keys, joins, lookup/selection UX, catalog governance, migration and security tests |

**Proposed choice: C**, provided technical review confirms that its added cost is reasonable for the learning MVP. This is a deliberate architectural investment based on a known product direction, **not** a request to prebuild visas, coworking, cost-of-living, or cultural content.

### Known limits of the proposal

- A catalog needs a consistent place granularity and identity model (e.g., city vs. country, duplicates, spelling/translations). Three hand-selected example cities are sufficient initially. Do not claim that a catalog of “193 countries” is equivalent to a city catalog.
- Visa guidance is not just a static property of a destination: nationality, purpose, duration, travel dates and other conditions matter. Its future model needs separate discovery, sources and maintenance.
- Repeated visits to the same place in one trip should be separate `trip_destinations` rows with their own IDs. Do **not** impose uniqueness on (`trip_id`, `place_id`).
- Joining tables is normal; actual performance impact must be measured rather than assumed.

## Open product decisions, not implicit requirements

1. **Ordering:** Is the itinerary always determined by `arrival_date`, or may travelers arrange stops before selecting dates? An explicit `position` supports manual ordering, but also requires keeping order consistent. **Proposed field, behavior unapproved.**
2. **Dates:** Are dates mandatory when a stop is first added? Must stops fit within the trip's period? Can there be gaps, revisits or overlaps? What happens if trip-level dates change?
3. **Catalog matching:** How should existing free-text destinations be mapped to `places` when ambiguous, missing or not found? Avoid silently assigning an incorrect place.
4. **Trip dates:** Are start/end entered independently or derived from stops?
5. **Validation:** How frequently do target users plan multi-city trips or reuse place content? Test with actual travelers before expanding beyond the small example.
6. **Future content:** Which information belongs to the place, and which is traveler-dependent or time-sensitive?

## Access, integrity, and deletion

- **`trips`:** Only the owner may read and change private trips. Verify actual RLS policies and constraints.
- **`trip_destinations`:** Ownership derives through its parent `trip_id`. A valid foreign key alone is **not authorization**; policies for reading, inserting, updating and deleting must enforce access to the owning trip, including checking reassignment attempts.
- **`places`:** Shared read access may be appropriate, but editing must be controlled; never let ordinary clients freely rewrite canonical catalog entries. Verify Data API grants as well as RLS.
- **Delete trip:** Propose `trip_destinations.trip_id → trips.id ON DELETE CASCADE`, after verifying RLS and behavior. Confirm destructive actions explicitly. Deleting a trip does **not** delete shared `places`.
- **Delete stop:** Removes only that stop, not its parent trip or referenced place.
- **Delete place:** A referenced place must not vanish silently; decide a restricted/archival policy before implementing catalog deletion.
- All multi-step writes and changes to position/ordering require a consistency strategy and tests.

## Incremental migration and compatibility

**No schema change is approved by this ADR.** The Supabase schema, constraints and RLS must be audited while the database is accessible. The checked-in TypeScript types and trip client currently describe a single `trips.destination` field, but repository types do not prove the live schema.

Suggested rollout for technical review:

1. Audit current tables, constraints, ownership policies, APIs, and trip CRUD behavior. Establish an isolated test environment.
2. Add `places` and `trip_destinations` **without removing `trips.destination`**. Seed three example place records for testing, with no mass catalog import.
3. Plan a **backfill**: for each eligible existing trip, match its destination text to a place **only when unambiguous**; create one stop linked to the existing trip. Document and manually resolve unmatched/ambiguous values, rather than discarding data.
4. Reconcile original trip count, expected stop count, missing/duplicate associations, place matches and sample field values. Test access boundaries for different users and cascading deletion.
5. Evolve frontend reads/writes incrementally, with an explicit compatibility or synchronization plan while legacy and new representations coexist. Test create/edit/delete and retried writes.
6. Verify rollout and recovery approach using nonproduction data, including how to handle writes made after the backfill. Consider deprecating the legacy column only after proven independence.

**Rollback caution:** Rolling back application code is not equivalent to reversing a data migration. Prefer a reversible additive phase and a validated data recovery plan.

## Review / implementation gates

- [ ] Product review of three entities and their responsibilities
- [ ] Technical evaluation of cost vs. two-entity model, including catalog lookup and consistency
- [ ] Decide dates and sorting behavior before committing to `position` semantics
- [ ] Inspect actual Supabase schema, foreign keys and RLS/access grants
- [ ] Define place identity, matching and handling of unknown free-text destinations
- [ ] Define migration, reconciliation, backwards compatibility and recovery plan
- [ ] Test owner isolation, repeat visits, reordering, deletions and preservation of shared places
- [ ] Validate small-scale UI with travelers before expanding destination-level features

## Related navigation decisions

- Public landing page remains separate from the internal app Home.
- Guest exploration uses fictional read-only trip data, not anonymous database writes.
- Internal app Home → trip overview → individual stops/place detail; contextual trip navigation remains a separate UX decision.
- No code, Supabase migration, RLS change or deployment is authorized by this document.

---

*Proposed architecture for review, not a claim of implemented behavior or verified live database schema.*
