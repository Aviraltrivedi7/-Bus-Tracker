import * as db from "./db";
import { sendFcmNotification } from "./fcm";
import { getLiveTransitSnapshots, type PortalRouteCode } from "./transit";
import { canSendProximityAlert, findProximityCandidates, getFavouriteEndpointTargets, type LiveSnapshot } from "../lib/proximity-alerts";

function parseLog(value: string) { try { const parsed = JSON.parse(value) as Record<string, unknown>; return Object.fromEntries(Object.entries(parsed).flatMap(([key, timestamp]) => typeof timestamp === "number" ? [[key, timestamp]] : [])); } catch { return {}; } }

export async function monitorRemoteAlerts() {
  const subscriptions = await db.listRemoteAlertSubscriptions();
  const routeCodes = [...new Set(subscriptions.flatMap((subscription) => { try { return getFavouriteEndpointTargets(JSON.parse(subscription.favoriteStopIds) as string[]).map((target) => target.routeCode); } catch { return []; } }))] as PortalRouteCode[];
  if (!routeCodes.length) return { checked: subscriptions.length, sent: 0, skipped: "no-eligible-endpoints" as const };
  const snapshots = await getLiveTransitSnapshots(routeCodes) as LiveSnapshot[];
  let sent = 0;
  for (const subscription of subscriptions) {
    let favoriteStopIds: string[];
    try { favoriteStopIds = JSON.parse(subscription.favoriteStopIds) as string[]; } catch { continue; }
    const alertLog = parseLog(subscription.recentAlertLog);
    const candidates = findProximityCandidates(favoriteStopIds, snapshots, subscription.alertRadiusMeters === 500 ? 500 : 1000).filter((candidate) => canSendProximityAlert(alertLog, candidate.key));
    for (const candidate of candidates) {
      await sendFcmNotification({ deviceToken: subscription.deviceToken, title: `${candidate.routeNumber} bus is near ${candidate.stopName}`, body: `Bus ${candidate.busNumber} is within about ${candidate.distanceMeters} m of your saved route endpoint.`, data: { stopId: candidate.stopId, routeId: candidate.routeId, busNumber: candidate.busNumber } });
      alertLog[candidate.key] = Date.now(); sent += 1;
    }
    if (candidates.length) await db.updateRemoteAlertLog(subscription.id, alertLog);
  }
  return { checked: subscriptions.length, sent };
}
