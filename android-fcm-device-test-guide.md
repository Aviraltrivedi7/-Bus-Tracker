# Bus Tracker Pro — Physical Android FCM Test Guide

This guide tests **Firebase Cloud Messaging (FCM)** on a real Android phone. It does not publish the app to an app store and it does not activate the production background alert schedule.

> **Important:** Remote push notifications do not work in Expo Go for this SDK. Use a physical Android device with a development build. Local in-app notifications can still be checked in Expo Go, but that is not an FCM test.

## 1. Firebase Console Configuration

Open the existing Firebase project that already owns the server-side service-account credential. In **Project settings → Your apps**, add an Android app using this exact package name:

```text
com.app.bustrackerpro
```

Do not add a different application ID, because the generated Android build uses the package above. Download the resulting **`google-services.json`** file.

| What to do | Requirement |
|---|---|
| Android app ID | `com.app.bustrackerpro` exactly |
| SHA-1 / SHA-256 | Optional for basic FCM token and notification delivery; needed later if Firebase products such as Google Sign-In require them |
| Configuration file | Download `google-services.json` from the Android app entry |
| Server credential | Already configured server-side as `FCM_SERVICE_ACCOUNT_JSON`; do not paste it into the mobile app |

## 2. Add the Android Firebase File Locally

Place the downloaded file at the repository root:

```text
bus-tracker-pro/google-services.json
```

The file is intentionally ignored by source control. After it is available, add this configuration to the existing `android` object in `app.config.ts`:

```ts
googleServicesFile: "./google-services.json",
```

This change requires a new Android binary. Do not put the contents of `google-services.json` in an environment variable, client-side TypeScript file, or the FCM service-account variable.

## 3. Build and Install a Development APK

Use a **physical Android device**, not an emulator. Keep the app unpublished: generate a development APK from the project’s managed build flow when you are ready to test. Do not attempt a manual Android build in the sandbox.

The device should run Google Play Services and have a working internet connection. Install the resulting development build, then open it once before testing notifications.

## 4. Register a Device Token in the App

On the physical device:

1. Open **Bus Tracker Pro** and sign in from **Settings → Account Sync**. User-owned favourites and device registration now require authentication.
2. Add at least one eligible favourite **route endpoint**. The public Kanpur source currently supports endpoint-radius alerts only; intermediate-stop alerts remain unavailable.
3. Enable native alerts in the Alerts screen. On Android 13 or newer, allow the notification permission prompt.
4. Confirm that the app creates the `bus-alerts` channel. The Android system must permit notifications for this channel.
5. Open the Alerts/Settings readiness card. It should eventually show **“Device ready for remote alerts”** when the phone has returned a native FCM token and the server registration succeeds.

If the readiness card says **“Device token unavailable”**, confirm that the app is a development build rather than Expo Go, notification permission is allowed, and the Firebase JSON package name matches `com.app.bustrackerpro`.

## 5. Controlled FCM Delivery Test

Before testing proximity logic, use a controlled FCM test message from the server-side test path. The test must include:

```json
{
  "token": "<registered native FCM token>",
  "notification": {
    "title": "Bus Tracker Pro test",
    "body": "FCM delivery is working on this Android device."
  },
  "android": {
    "priority": "high",
    "notification": {
      "channel_id": "bus-alerts"
    }
  }
}
```

Never expose the device token in UI, screenshots, logs, or chat. Confirm delivery in each state: app open, backgrounded, and removed from recent apps. The expected result is an Android notification on the `bus-alerts` channel. A server success response alone is not sufficient.

## 6. Controlled Arrival-Alert Test

The production scheduler must remain disabled. For a controlled test only, invoke the existing cron-protected remote-alert monitor using a real, source-backed live vehicle and a favourite route endpoint within the user’s selected radius. Verify all of the following:

| Check | Expected result |
|---|---|
| Route/endpoint eligibility | Alert logic skips unsupported intermediate stops. |
| Duplicate protection | Repeating the same monitor run during the cooldown does not generate another notification. |
| Data integrity | The notification names the real public GPS route/bus only; it does not claim a fabricated ETA. |
| Failure isolation | An invalid token is recorded as a delivery issue without blocking another registered device. |
| Foreground behavior | The app displays the notification banner through its configured handler. |

## 7. Troubleshooting

| Symptom | Most likely check |
|---|---|
| No notification prompt | Android 13+ needs the notification channel to exist before the prompt; reopen the app and verify alerts are enabled. |
| Token unavailable | Ensure this is a physical development build, not Expo Go; verify `google-services.json` package name. |
| Server returns FCM auth error | Verify the existing server-only service account belongs to the same Firebase project as `google-services.json`. |
| Server says sent but phone displays nothing | Inspect Android app notification permission and `bus-alerts` channel settings; test in background as well as foreground. |
| Readiness remains idle | Sign in, add a favourite endpoint, enable alerts, and retry registration. |
| No arrival alert | Current public source may have no qualifying live vehicle near a source-backed endpoint; this is expected and must not be replaced with simulated live data. |

## Final Test Record

Record the following without storing secrets: Android model/version, development build version, Firebase Android application ID, time of device-token registration, foreground/background/terminated delivery result, and the public source freshness at the arrival-alert test time. Leave the production monitor disabled until these results are reviewed.
