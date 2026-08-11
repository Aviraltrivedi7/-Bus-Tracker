import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "bus-alerts";
if (Platform.OS !== "web") Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export async function requestBusAlertPermission() {
  if (Platform.OS === "web") return false;
  try {
    if (Platform.OS === "android") await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: "Bus arrival alerts", importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 180, 120, 180], lightColor: "#1479E8" });
    const existing = await Notifications.getPermissionsAsync();
    const permission = existing.status === "granted" ? existing : await Notifications.requestPermissionsAsync();
    return permission.status === "granted";
  } catch { return false; }
}

export async function notifyBusNearFavouriteStop(input: { stopName: string; routeNumber: string; busNumber: string; distanceMeters: number; stopId: string }) {
  if (Platform.OS === "web") return false;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title: `${input.routeNumber} bus is near ${input.stopName}`, body: `Bus ${input.busNumber} is within about ${input.distanceMeters} m of this route endpoint. Open Bus Tracker Pro to view its live location.`, data: { stopId: input.stopId } }, trigger: null });
    return true;
  } catch { return false; }
}

export async function getAndroidDevicePushToken() {
  if (Platform.OS !== "android") return null;
  try { const token = await Notifications.getDevicePushTokenAsync(); return typeof token.data === "string" ? token.data : null; } catch { return null; }
}
