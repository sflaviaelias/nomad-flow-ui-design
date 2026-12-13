# GN-UX-07 Phase 2 · Controlled Create Trip preview

[PM approval](https://github.com/sflaviaelias/nomad-flow-ui-design/issues/42#issuecomment-7464198930) · [Provider validation #41](https://github.com/sflaviaelias/nomad-flow-ui-design/issues/41)

## Before and after

The captures show the running authenticated app at 1440 × 900 and 390 × 844 CSS px, with the same destination, dates and BRL amount. Before is the deployment-branch UI. After is this branch with the preview flag enabled, using the real Edge handler and deterministic responses in place of upstream GeoNames and Supabase Auth. The screenshots verify the UI and never represent live provider results.

| Viewport | Before | After |
| --- | --- | --- |
| Desktop | [1440 px before](before-desktop.png) | [1440 px after](after-desktop.png) |
| Mobile | [390 px before](before-mobile.png) | [390 px after](after-mobile.png) |

## Run the live preview

The redesigned `/trip/new` layout is also shown with the flag off or unset. In that mode the destination is entered and saved as plain text, and no autocomplete requests are sent. The steps below apply only to the separate, controlled autocomplete preview.

1. Use the existing **go-nomad-dev** Supabase project and a dedicated GeoNames account with web services enabled. Set `GEONAMES_USERNAME`, `DESTINATION_PREVIEW_ORIGIN` (the exact preview origin, without a trailing slash), and `DESTINATION_PREVIEW_USER_IDS` (comma-separated nonproduction Auth user UUIDs) as Supabase function secrets. Use a protected preview origin and dedicated reviewer accounts. Keep the GeoNames account out of Vite and logs.
2. Deploy only the `destination-autocomplete` Edge Function to go-nomad-dev using the checked-in function configuration. The function verifies the user with Supabase Auth, rejects anonymous users, and requires the configured origin and user allowlist. It fails closed when configuration is absent.
3. Configure the preview frontend with the go-nomad-dev URL and public publishable key, plus `VITE_DESTINATION_PREVIEW_ENABLED=true`. Keep that flag disabled in other builds. Sign into a permitted test account and open `/trip/new`. Do any save/delete checks with that account's disposable trips.
4. Type **Kazakhstan / Cazaquistão**, **Alm / Almaty**, **Lisboa / Lisbon**, **Paris**, **São Paulo / Sao Paulo**, a nonsense term and an empty query. In each locale record result order, city/country, region, provider ID, and whether the intended result is in the top five. Check plausible Paris variants and confirm language aliases retain the same provider ID. In the network panel record debounce separately from response time, distinguish cached requests, and record p50/p95 and failure counts across low-volume samples. Use the fixture tests for deliberate 429 and failure checks. Confirm a successful save retains the readable label and BRL and that Edit Trip still opens.
5. The preview has a five-minute bounded cache, a 20 requests/minute limit per user, a 100 uncached calls/hour limit per warm isolate, and cooldown on provider throttling. Isolates and restarts have independent counters. A shared limiter and real quota measurements are prerequisites to enabling this beyond the controlled allowlist.

## Data compatibility and proposed migration

A destination must be explicitly selected in the preview. Its typed GeoNames identity stays in the account-scoped session draft. The existing `trips.destination` column still receives the readable label. The preview saves through the same BRL create flow and keeps the edit path and historical trips compatible. No schema changes are part of this PR.

**Separate proposal for PM/technical review:** If durable identity is required before rollout, add nullable `destination_provider` and `destination_provider_id` columns to `trips`, with a paired-values check. Preserve `destination` as the display and legacy fallback. Write the label and identity together, and clear the pair atomically on free-text edits or replace it when typed edit support is approved. Leave existing rows null unless individually resolved. Later a separately reviewed ordered-stop migration can carry the verified identity into position one. No migration has been created or executed.

## Check a live deployment (#48)

- In Vercel, match the open deployment URL to its source branch and commit. Confirm the Preview flag above applies to that branch at build time and the Supabase URL points to go-nomad-dev. Rebuild after changing Vite settings. An Edge-only update needs no frontend rebuild.
- For the deployment reported in #48, the exact allowed origin is `https://nomad-flow-ui-design-lnqevz3cq-nomalab1.vercel.app`. If using a different deployment or alias, use its actual browser origin instead. Keep the single-origin restriction.
- Sign in as an allowlisted reviewer, open Network on `/trip/new`, and search **Lis**, **Alm**, then **Paris**, waiting for each response. Check for Lisbon (2267057), Almaty and Paris with region labels. Select a result, fill in dates and a BRL budget, save a disposable trip and reopen Edit to verify the label and amount.
- Match request times and statuses to go-nomad-dev → Edge Functions → destination-autocomplete → Invocations. Expect 204 for an uncached preflight and 200 with populated `places` for successful searches. No request with plain text suggests a disabled build flag. Check origin on preflight 403, session on POST 401, allowlist on POST 403 and missing configuration on 503. A 502 indicates lookup failure, not zero matches. Respect Retry-After on 429. Record only sanitized outcomes, never headers, tokens or provider URLs containing credentials.

## Controlled Vercel Production test

On https://nomad-flow-ui-design.vercel.app only, the authorized test rollout takes precedence over the Preview flag. Create Trip sends an authenticated empty query to check the existing allowlist before mounting the form. This uses no GeoNames credits. Denial, failure or a 3.5 second timeout preserves manual entry. To stop the rollout, revert the controlled-domain change and redeploy the frontend and function. Other origins retain the Preview configuration above.
