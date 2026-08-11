# Supplied Bus Tracker — Source Audit

## Executive Assessment

The supplied archive is a **Kanpur-focused Expo prototype**, not a production transit platform. It establishes a valuable rider experience foundation—nearby buses, bilingual transit records, route planning, bus tracking, favourites, and local preferences—but its live operations are generated entirely in the client. The FastAPI/Mongo backend only exposes a generic status-check endpoint and is not connected to routes, vehicles, plans, alerts, or transit data.

| Area | What the supplied app contains | Rebuild decision |
|---|---|---|
| **Platform** | Expo Router, React Native, TypeScript, AsyncStorage, Zustand, Expo Location, Expo Notifications, React Native Paper, and Reanimated. | Rebuild on the current Expo Router/TypeScript base while retaining dependable local persistence. |
| **Transit coverage** | 22 named Kanpur stops, seven routes (K1–K7), and five sample vehicles. | Preserve the Kanpur demo scope and normalize its data for clear rider-facing views. |
| **Live tracking** | Local coordinate interpolation and randomized delays; map is only a visual placeholder. | Clearly label the experience as a demo/data snapshot and use a richer, non-deceptive live-status visualisation. |
| **Journey planning** | Direct and one-transfer local route lookup, ranked by duration; fare and walking assumptions are hard-coded. | Retain understandable route comparisons while exposing transfer, duration, and fare assumptions clearly. |
| **Rider preferences** | Local favourites, search history, planned-journey history, language, notification, walking, and accessibility preferences. | Make these controls functional and persist them consistently with AsyncStorage. |
| **Permissions** | Location and notification permissions are requested at startup. | Request permissions only from a rider-initiated context and provide fallback experiences when declined. |

## Original Product Inventory

| Surface | Original behaviour | Audit finding |
|---|---|---|
| **Home** | Search shortcut, location/offline indicators, quick links, and nearby bus cards. | Strong daily-use entry point, but “nearby” does not calculate distance and service freshness is unclear. |
| **Search** | Searches local routes and stops; exposes AC and accessibility filters, recent searches, and popular routes. | Useful and worth retaining, though filters must affect results consistently. |
| **Route planner** | Lets riders pick two stops, swaps origin/destination, calculates direct/transfer routes, and stores recent journeys. | Core commuter feature; needs clear validation and an explicit no-route result. |
| **Route details** | Stop timeline, route statistics, favourites, amenities, and service update summary. | Good information architecture; strengthen ETA hierarchy and state clarity. |
| **Track tab** | Placeholder map, active-bus list, active vehicle panel, occupancy, access features, and small save/notify controls. | Product promise exceeds implementation because the map and tracking feed are simulated. |
| **Live-tracking detail** | Auto-refreshing bus status, placeholder map, route progress, capacity, accessibility, and actions. | Strong concept; rebuild as an honest live-status dashboard with refresh time and route-progress graphic. |
| **Settings** | Language, notification/accessibility switches, offline and map options, permissions, and app information. | Several controls are visual-only; rebuilt screen will only show settings that change behaviour. |

## Data and Logic Audit

The source models bus stops with English and Hindi names, latitude/longitude, and amenities; routes with ordered stop lists and estimated durations; buses with speed, capacity, occupancy, accessibility, AC, status, delay, and ETA; and user preferences for language, alerts, favourites, search history, and planner options. The journey algorithm searches direct routes first and then one-transfer combinations through a shared stop. It ranks results by total duration and persists recent journeys, searches, and favourites locally.

The simulation advances vehicles every thirty seconds based on a linear interpolation between two stop coordinates. It injects random delays, so ETA, vehicle status, and crowding are **illustrative rather than live transit information**. This limitation must be clear in the rebuild, especially because the original map uses a custom placeholder instead of actual geographic rendering.

## Rebuild Scope

The rebuilt app will retain the valuable Kanpur demonstration dataset and commuter-oriented flows, but it will improve the experience through a modern four-tab navigation model: **Home, Saved, Alerts, and Settings**. Route search, route detail, and a dedicated live-status screen will be pushed from these stable primary destinations. The interface will simplify dense controls, support English/Hindi labels where available, persist favourites and reminder choices, offer coherent empty/loading/offline states, and make the data-refresh status visible.

The rebuild will not claim a real-time vehicle feed or deploy a transit backend without an authenticated operational data source. The resulting application will instead provide a polished, testable local-demo experience designed so a future GTFS-realtime or city-operator feed can replace the local data adapter without restructuring the user experience.
