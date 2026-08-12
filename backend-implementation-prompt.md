# Bus Tracker Pro — Backend Implementation Prompt

Copy the prompt below into the coding agent that will implement the backend.

---

## Prompt

You are a senior TypeScript backend engineer. Implement a secure, production-oriented backend for **Bus Tracker Pro**, a React Native Expo app for Kanpur city e-bus discovery, live vehicle tracking, saved stops, and arrival alerts. Work directly in the existing repository; **do not publish, deploy, enable production scheduling, or alter the app’s visible demo data into fake live data**.

The backend must preserve the following truth boundary: published schedules and fares are catalogue data; public GPS coordinates are only live vehicle positions; no per-stop live ETA or live fare may be shown unless it originates from an authorised provider response. Demonstration-only ETA/progress must stay separated from backend live responses and must remain explicitly labelled in the mobile UI.

### Existing System to Preserve

| Area | Current implementation | Required treatment |
|---|---|---|
| Mobile stack | Expo SDK 54, React Native, TypeScript, Expo Router, React Query | Keep the Expo Go-compatible experience working. |
| API stack | Node.js, Express, tRPC v11, Zod, SuperJSON | Add typed routers and validated inputs; retain `/api/trpc`. |
| Database | Drizzle ORM with `mysql2` and a MySQL/TiDB-style `DATABASE_URL` | Use Drizzle schema + migration workflow; do not assume PostgreSQL. |
| Existing live adapter | `server/transit.ts` calls the public Kanpur Smart City e-Bus portal, validates vehicle coordinates, caches live data for 20 seconds and route paths for 10 minutes | Keep it server-side, do not expose upstream device identifiers, and harden its freshness/error metadata. |
| Existing push path | FCM HTTP v1 helper using `FCM_SERVICE_ACCOUNT_JSON`; device-token registration and a cron-only remote-monitor endpoint already exist | Keep secrets server-side, do not log tokens, and improve ownership, delivery state, and failure handling. |
| Current DB tables | `users` and `remote_alert_subscriptions` | Migrate the basic remote-alert table to a normalized, authenticated data model without losing a safe migration path. |

### Primary Objective

Build a backend that makes the app’s catalogue, live GPS, user-saved data, alert preferences, and notification registration reliable and maintainable. The app must work with **actual source-backed Kanpur data** now, while being ready for an authorised KCTSL/Chalo/eCityBus API later. Do not request arbitrary API keys from the user. If authorised operator API credentials are unavailable, preserve clear `unavailable` states rather than manufacturing data.

### Architecture Requirements

Use the existing `server/`, `drizzle/`, `lib/`, and `shared/` structure. Do not modify framework internals under `server/_core/` unless absolutely required by the framework. Keep database access in `server/db.ts` or focused repository modules, external transit provider logic in `server/transit.ts` or provider-specific modules, and tRPC input/output orchestration in `server/routers.ts`.

Add domain types in `shared/types.ts` where they are needed by both backend and mobile code. Return typed, stable response objects; avoid returning database implementation details or raw upstream payloads to the mobile client.

### Data Model and Migrations

Create a normalized schema with sensible foreign keys, unique constraints, and indexes. First inspect the existing schema and generated SQL. Then generate a new migration, read the generated SQL, and apply it only after verifying it is additive and safe.

Implement at least the following entities:

| Entity | Minimum fields and constraints |
|---|---|
| `transit_routes` | Stable internal ID, public route code, route number/name, origin, destination, source URL/name, effective/published date, live-GPS capability, active flag, timestamps. Route code must be unique. |
| `transit_stops` | Stable internal ID, normalized name, latitude/longitude only when source-backed, source metadata, timestamps. Use a uniqueness strategy that does not merge genuinely different stops with the same name. |
| `route_stops` | Route ID, stop ID, sequence number, direction/variant where applicable, published arrival/departure notes. Enforce one sequence per route direction. |
| `route_timetables` | Route ID, service day/type, departure time, direction, source metadata, published date. This is schedule data, not live ETA data. |
| `fare_rules` | Route ID, origin stop/zone where known, destination stop/zone where known, fare amount/currency, source metadata, effective date. Do not infer fares. |
| `data_sources` | Source name, canonical URL, source kind, last reviewed/fetched timestamp, freshness/status, licence or access note where known. |
| `saved_routes` | Authenticated user ID, route ID, timestamps; unique per user and route. |
| `favourite_stops` | Authenticated user ID, stop ID, optional nickname, `alertRadiusMeters` restricted to 500 or 1000, alert enabled/paused state, timestamps; unique per user and stop. |
| `push_devices` | Authenticated user ID, platform, FCM/device token, token status, last seen timestamp, timestamps. Ensure the same token cannot silently belong to multiple users. Do not include tokens in any API response. |
| `alert_deliveries` | Favourite-stop ID, push-device ID, route/bus identifiers when available, event key, distance, sent/failed/skipped status, provider message ID if returned, reason/error code, timestamp. Use it for idempotency and cooldowns. |

Do not persist every GPS coordinate by default. Treat live snapshots as short-lived cached data. If a future audit/history feature is added, make it opt-in with a documented retention policy and aggregated or bounded storage.

### API Design

Add tRPC routers with Zod validation, explicit maximum lengths, and clear error codes. Use `publicProcedure` only for read-only public catalogue and public live-status endpoints. Use `protectedProcedure` for all saved data, favourite stops, device-token registration, alert preferences, and delivery history. Handle `UNAUTHORIZED` on the mobile client rather than failing silently.

Implement the following endpoint groups:

| Router | Operations |
|---|---|
| `transit.catalogue` | List/search routes and stops; fetch route detail with ordered stops, published schedules, and only source-backed fares; expose source coverage/freshness. |
| `transit.live` | Return validated public live vehicle positions plus `fetchedAt`, `source`, `freshness`, and `availability`. Do not include ETA fields unless a provider actually supplies them. Provide individual route and bounded batch queries. |
| `savedRoutes` | Authenticated list, add, remove. Make writes idempotent. |
| `favouriteStops` | Authenticated list, create/update nickname, radius, enabled state, and delete. Return only the calling user’s records. |
| `pushDevices` | Authenticated register, refresh last-seen state, deactivate/revoke. Validate platform and token shape; never return the raw token. |
| `alerts` | Authenticated list of recent delivery states and preference status. Do not expose other users’ alerts or device data. |
| `adminTransit` | Admin-only source ingestion/review and data-quality actions. Do not expose this router to ordinary users. |

For public status responses, use a consistent shape such as `availability: "live" | "stale" | "unavailable"`, `fetchedAt`, `source`, `sourceUrl`, and `message`. A provider/network failure must return a controlled unavailable or stale state—not an invented zero-bus result. Preserve the current 12-second upstream timeout, but add retry behaviour only for safe transient failures, with bounded backoff and no retry storm.

### Transit Provider Layer

Refactor the current public portal integration behind a small provider interface. The first provider is the Kanpur Smart City e-Bus portal. It must validate coordinates, route codes, response shape, maximum response size, and timestamps; use bounded TTL caching; and prevent duplicate upstream calls for the same route when a request is already in flight.

Add an `AuthorisedOperatorProvider` interface and a disabled placeholder adapter for a future KCTSL/Chalo/eCityBus contract. It must not be activated without an authorised endpoint and the appropriate server-side configuration. Its contract may support official per-stop ETA, fare, and service advisories later, but the current UI must continue showing these as unavailable unless the provider actually returns them.

### Arrival Alert Worker

Retain the existing server-only remote alert evaluator but rebuild it around the normalized tables. It may evaluate only source-backed endpoint geometry until an authorised source supplies reliable intermediate-stop information. For each eligible favourite stop, compare validated public live vehicle coordinates with the 500 m or 1 km user-selected radius; deduplicate by a deterministic event key; use a configurable cooldown; and store every sent, failed, or suppressed outcome in `alert_deliveries`.

The worker must remove or deactivate invalid/expired FCM tokens after confirmed provider errors. A single notification failure must not stop processing remaining subscriptions. Use bounded concurrency and structured redacted logs. Keep the existing cron-only HTTP endpoint protected by runtime cron authentication. Leave its production schedule **disabled**; provide a documented local/manual test path only.

Do not implement minute-level polling through an AI scheduler. If the owner later explicitly asks to activate remote alerts, use the managed application scheduler to invoke the existing protected endpoint at a sensible interval, initially no more frequent than once per minute. If the product later needs sub-minute processing or a permanently connected realtime stream, present a separate hosting decision instead of silently enabling an always-on process.

### Push Notification Requirements

Keep `FCM_SERVICE_ACCOUNT_JSON` as a server-only secret. Validate required service-account fields at startup or through a protected diagnostic operation that exposes no secret material. Cache access tokens safely, time out outbound requests, and record FCM message IDs where available. Ensure Android notification channel ID remains `bus-alerts`.

Remote push must be described as requiring a physical development/production mobile build; it is not supported by Expo Go in the current SDK environment. Do not claim that background delivery has been activated until a real device token is registered, credentials are valid, and controlled device testing has passed.

### Security and Privacy Requirements

Tighten CORS so credentialed requests are limited to an explicit allowlist of trusted app/web origins rather than reflecting arbitrary origins. Enforce Zod validation on every tRPC input. Add rate limiting for unauthenticated live/search queries and stricter per-user limits for write endpoints and token registration. Do not log access tokens, FCM tokens, service-account contents, user location, or full upstream payloads. Use structured logs with request IDs and redacted error details.

Protect user-owned records with `protectedProcedure` and ownership checks at the repository query level—not just UI filtering. Use least-privilege input fields, server-controlled timestamps, parameterized Drizzle queries, and no raw SQL built from user input. Add a simple health/readiness report that separates API health, database connectivity, portal availability, and FCM configuration status without leaking secrets.

### Mobile Integration Requirements

Replace local-only saved routes/favourite stops with authenticated server-backed sync only after the corresponding APIs are stable. Preserve AsyncStorage as an offline draft/cache and implement deterministic reconciliation: server is authoritative after sign-in, local records are merged only by user-visible route/stop identity, conflicts favour the latest explicit user action, and no favourite is deleted silently.

Mobile screens must show loading, empty, offline, stale, unauthenticated, and retry states. Keep the existing clearly labelled demo route progress independent of live API data. The live map should refresh through React Query with an interval appropriate to the cached source, not an aggressive unbounded loop.

### Testing and Acceptance Criteria

Add deterministic Vitest coverage for route/stop validation, source-freshness states, provider parsing, cache behaviour, database repository ownership checks, route/stop search, favourites and radius changes, push token registration/revocation, cooldown/idempotency, invalid-token handling, and FCM failure isolation. Mock network and FCM requests. Keep all existing tests passing.

Before concluding work, run:

```bash
pnpm test
pnpm check
pnpm lint
```

Deliver a concise implementation report that lists schema migrations, router operations, security controls, test results, and the exact items still blocked by authorised operator API access or physical-device push testing. Do not publish or deploy anything. Do not fabricate live ETA, fare, stop sequence, or vehicle data.

---

## Non-Negotiable Constraints

| Constraint | Required behaviour |
|---|---|
| No publishing | Do not deploy, publish, or enable a production scheduler. |
| Real-data integrity | Never label demo values as real-time information. |
| API access | Do not ask for arbitrary external API keys; leave operator-only fields unavailable until authorised access exists. |
| Firebase | Reuse the existing server-only service-account integration; do not reveal the credential. |
| Expo Go | Keep current features Expo Go-compatible, but clearly gate remote push behind a physical build. |
| Database | Use the repository’s existing Drizzle + MySQL/TiDB setup and safe additive migrations. |
