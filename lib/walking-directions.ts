export type DirectionCoordinate = { latitude: number; longitude: number };

export function getWalkingDirectionsUrls(platform: "ios" | "android" | "web", destination: DirectionCoordinate, label: string) {
  const coordinate = `${destination.latitude},${destination.longitude}`;
  const encodedLabel = encodeURIComponent(label);
  const fallbackUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordinate}&travelmode=walking`;
  if (platform === "ios") return { primaryUrl: `http://maps.apple.com/?daddr=${coordinate}&dirflg=w`, fallbackUrl };
  if (platform === "android") return { primaryUrl: `geo:0,0?q=${coordinate}(${encodedLabel})`, fallbackUrl };
  return { primaryUrl: fallbackUrl, fallbackUrl };
}
