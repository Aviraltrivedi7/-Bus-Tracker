# Bus Tracker Pro — Mobile Experience Design

## Product Direction

Bus Tracker Pro will be rebuilt as a fast, reliable daily-commute companion. The product prioritizes one-handed, portrait use: a rider should be able to locate their next bus, understand its live status, and set an arrival reminder in a few intentional taps. The supplied source archive will refine this brief after inspection; this document defines the initial design direction for the rebuild.

The source audit confirms a Kanpur demo network with local simulated vehicle movement rather than a connected city data feed. The rebuild will preserve that useful scope but present every time-sensitive item as a **demo status snapshot**, including visible update time and explanatory wording. The primary navigation will focus on **Home, Saved, Alerts, and Settings**; route discovery and live vehicle status remain focused drill-down screens.

## Screen List

| Screen | Primary content and functionality |
|---|---|
| **Home** | Nearby routes, the rider's saved stops, current service alerts, and a clear “Where are you going?” trip search entry point. |
| **Route Search** | Searchable origin and destination fields, suggested popular destinations, and recent searches. |
| **Route Detail** | Route number, direction selector, ordered stops, live bus status, service notice, estimated arrivals, and controls to save the route or set an alert. |
| **Live Map** | Map-focused view with moving bus markers, stop pins, an active vehicle summary card, and a return control. |
| **Saved** | Persisted favourite routes and stops, each with concise next-arrival information and quick removal controls. |
| **Alerts** | Active service announcements and rider-created arrival reminders, with read and enable states. |
| **Settings** | Theme preference, notification permission status, data refresh details, and application information. |

## Key User Flows

| User goal | Flow |
|---|---|
| Find the next bus | Home → tap a nearby or saved route → Route Detail → select direction/stop → review arrivals. |
| Plan a new journey | Home → “Where are you going?” → Route Search → choose a route result → Route Detail. |
| Follow a bus live | Route Detail → “Track live” → Live Map → tap a bus marker → review live vehicle card. |
| Receive an arrival reminder | Route Detail → choose an upcoming trip → “Remind me” → confirm → Alerts displays the scheduled reminder. |
| Save a frequent commute | Route Detail or Home → tap save control → Saved tab → next arrival remains available from the saved card. |

## Visual System

The identity uses a **deep transit navy** (`#102A43`) for confidence and navigation, an **electric blue** (`#1479E8`) for high-priority actions and live-location indicators, and **signal amber** (`#F7A928`) for time-sensitive warnings. Soft cloud backgrounds (`#F5F8FC`) and white cards establish spacious hierarchy, while dark mode uses midnight blue (`#071A2D`) rather than pure black. Rounded 16–20 px surfaces, tabular arrival times, prominent route-number pills, and restrained shadows make transit information scannable at a glance.

## Interaction Principles

Primary reach targets stay in the lower half of the screen where possible, with the tab bar reserving Home, Saved, Alerts, and Settings as stable destinations. Tap feedback is subtle and tactile. Empty, loading, offline, and unavailable states are explicit so the rider never mistakes illustrative content for live vehicle information. Status labels always pair color with text, preserving accessibility for all riders.

## Verified Data and Official Live-Service Pattern

The upgraded product will present a **source-first transit directory** rather than simulated vehicle data. A route card will state its source, route endpoint pair, data coverage, and whether a current fare or complete stop list is published. The route detail screen will distinguish between verified endpoints and the full operational stop list, which is only shown after the rider opens the authorised operator service.

The live-status destination becomes a short, high-clarity handoff screen. It explains that Kanpur live GPS and ETA are delivered through the official Chalo/KCTSL partnership and the Directorate of Urban Transport’s eCityBus UP application. One prominent control opens Chalo’s Kanpur service; a secondary control opens the eCityBus UP listing. The design deliberately never shows green “live” indicators, moving markers, ETAs, or fares unless the upstream authority publishes that item with an effective date.
