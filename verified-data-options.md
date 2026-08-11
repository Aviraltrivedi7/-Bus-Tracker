# Kanpur Transit Data Upgrade — Source Assessment and Build Choices

## What Can Be Verified Today

The official Kanpur Smart City e-bus portal publicly indexes current electric-bus route codes and origins/destinations, including **KE1 (Sanjeev Nagar–IIT), KE1C (Ghanta Ghar–Bindki), KE2 (Ghanta Ghar–Raniya), and KE4 (Jajmau–Bithoor)**. The same portal was not reachable from the current environment, so its stop-by-stop route records and fare table cannot responsibly be copied into the product until the authority confirms access. [1]

Kanpur has active consumer live-tracking services. Chalo states that it partners with **Kanpur City Transport Service Limited (KCTSL)** to provide live tracking of all Kanpur buses, including vehicle locations, arrival times, route planning, and service updates. [2] The Directorate of Urban Transport’s official **eCityBus UP** app also describes GPS-based live tracking and ETA, digital tickets, passes, and route information; its Play Store listing was updated on **31 July 2026**. [3]

Neither reviewed consumer product publishes a supported public developer API, GTFS feed, or documented endpoint for inserting live Kanpur vehicle locations and ETAs into a separate third-party application. Reverse-engineering or scraping private application requests would not provide a reliable or authorized integration. Therefore, an embedded “real-time” screen needs written provider access or an official API credential.

The only fare detail recovered from a readable source is a **2021 report**, which described distance-based e-bus slabs ranging from ₹3–₹5 for 0–3 km to ₹42–₹50 for 36–42 km. This is historical reporting, not a current official fare confirmation, and will not be shown as current fare data in the app without a newer KCTSL/Directorate source. [4]

## Implementation Choices

| Approach | Rider experience | Trade-offs | Setup complexity |
|---|---|---|---|
| **Official-data catalogue + official live-app handoff** | The app shows only routes, stops, fares, and update dates verified from official records. The “Live” action opens Chalo/eCityBus for its current GPS/ETA screen. | No misleading live data and no third-party credential required, but live positions remain in the authority’s app rather than inside Bus Tracker Pro. | Low |
| **Provider-approved KCTSL/Chalo/eCityBus API integration** | Bus Tracker Pro receives authorized vehicle position, ETA, alert, and fare updates within its own screens, including source/update timestamps. | This is the only route that can truthfully provide embedded real-time detail. It requires an agreement, API documentation, and credentials from the provider. | Medium to high |
| **Public timetable/maps provider** | The app can show externally maintained route and schedule data if the provider supports Kanpur, while live tracking remains explicitly unavailable. | Can broaden trip planning but does not solve city-bus GPS/ETA without a separate authorized feed. | Medium |

## UI Direction for the Upgrade

The upgraded interface will separate three concepts that were previously blended: **published timetable**, **last source update**, and **live vehicle position**. Route cards will show a source badge and “updated at” time; the fare panel will show fare basis and effective date; the stop timeline will include every verified stop; and the live screen will only display a green live state after the authorized feed succeeds. If the feed is unavailable, the screen will show a clear data-source action instead of simulated movement.

## References

[1]: https://e-bus.kanpursmartcity.org/ "Kanpur Smart City e-Bus route portal"
[2]: https://chalo.com/kanpur "Chalo — Live Bus Tracking in Kanpur"
[3]: https://play.google.com/store/apps/details?id=com.up.eCitybus&hl=en_US "eCityBus UP — Google Play"
[4]: https://www.knocksense.com/kanpur/kanpur-25-e-buses-begin-today/ "Kanpur e-bus fare report, 2021"
