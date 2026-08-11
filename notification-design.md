# Favourite-Stop Alert Design

## Scope

Bus Tracker Pro will request native notification permission only after a rider saves a favourite stop or explicitly enables its alert. The app will create a local `bus-alerts` notification channel on Android and use a foreground notification handler so alerts are visible while the tracker is active.

## Proximity Logic

The public Kanpur e-Bus portal currently provides live bus coordinates and route-path coordinates, but does not publish named intermediate stops, ETAs, or vehicle next stops. A radius alert is therefore eligible only when a favourite stop is an imported **endpoint** of a route with public live GPS. Its point is the matching first or last coordinate of that public route path. The alert uses a default 750 m radius and a four-hour per-bus/per-stop cooldown. The app will never infer a named next stop or ETA.

## Notification Limit

The first implementation uses local device notifications while the application is active and polling live portal data. A remotely delivered background alert would require an approved, background-capable data feed plus configured push credentials; it is not claimed as implemented. Expo documentation notes that remote push notifications are unavailable in Android Expo Go from SDK 53, while local notifications remain available.[1]

## References

[1]: https://docs.expo.dev/versions/latest/sdk/notifications/ "Expo Notifications documentation"
