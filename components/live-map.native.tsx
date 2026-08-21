import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

export type MapPoint = { latitude: number; longitude: number };
export type MapRegion = MapPoint & { latitudeDelta: number; longitudeDelta: number };
export type NearbyTransitMarker = MapPoint & { id: string; kind: "saved-route" | "favourite-stop"; title: string; detail: string; routeId: string; stopId?: string };
export type LiveMapHandle = { animateToRegion: (region: MapRegion, duration?: number) => void; fitToCoordinates: (coordinates: MapPoint[]) => void };
export type LiveMapProps = { path: MapPoint[]; vehicles: (MapPoint & { busNumber: string; routeCode: string })[]; region: MapRegion; selectedBusNumber?: string | null; onVehiclePress?: (busNumber: string) => void; userLocation?: MapPoint | null; nearbyMarkers?: NearbyTransitMarker[]; onNearbyMarkerPress?: (marker: NearbyTransitMarker) => void };

export const LiveMap = forwardRef<LiveMapHandle, LiveMapProps>(function LiveMap({ path, vehicles, region, selectedBusNumber, onVehiclePress, userLocation, nearbyMarkers = [], onNearbyMarkerPress }, ref) {
  const mapRef = useRef<MapView>(null);
  const pulse = useRef(new Animated.Value(0.6)).current;
  useImperativeHandle(ref, () => ({ animateToRegion: (nextRegion, duration = 550) => mapRef.current?.animateToRegion(nextRegion, duration), fitToCoordinates: (coordinates) => { if (coordinates.length) mapRef.current?.fitToCoordinates(coordinates, { edgePadding: { top: 54, right: 42, bottom: 70, left: 42 }, animated: true }); } }), []);
  useEffect(() => {
    if (!userLocation) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.parallel([Animated.timing(pulse, { toValue: 1.45, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0.6, duration: 1100, easing: Easing.in(Easing.quad), useNativeDriver: true })]),
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse, userLocation]);
  return <MapView ref={mapRef} style={styles.map} initialRegion={region}>{path.length ? <Polyline coordinates={path} strokeColor="#1479E8" strokeWidth={4} /> : null}{vehicles.map((vehicle) => <Marker key={vehicle.busNumber} coordinate={{ latitude: vehicle.latitude, longitude: vehicle.longitude }} title={vehicle.busNumber} description={`${vehicle.routeCode} · Live portal position`} pinColor={selectedBusNumber === vehicle.busNumber ? "#E38216" : "#1479E8"} onPress={() => onVehiclePress?.(vehicle.busNumber)} />)}{nearbyMarkers.map((marker) => <Marker key={marker.id} coordinate={marker} title={marker.title} description={marker.detail} anchor={{ x: 0.5, y: 1 }} onPress={() => onNearbyMarkerPress?.(marker)}><View style={[styles.transitMarker, marker.kind === "favourite-stop" ? styles.favouriteMarker : styles.savedRouteMarker]}><Text style={styles.transitMarkerText}>{marker.kind === "favourite-stop" ? "★" : "R"}</Text></View></Marker>)}{userLocation ? <Marker coordinate={userLocation} title="Your current location" description="Location is used only to center this map." anchor={{ x: 0.5, y: 0.5 }}><View style={styles.userMarker}><Animated.View style={[styles.userPulse, { transform: [{ scale: pulse }], opacity: pulse.interpolate({ inputRange: [0.6, 1.45], outputRange: [0.7, 0] }) }]} /><View style={styles.userDotOuter}><View style={styles.userDot} /></View></View></Marker> : null}</MapView>;
});

const styles = StyleSheet.create({
  map: { flex: 1 },
  userMarker: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  userPulse: { position: "absolute", width: 38, height: 38, borderRadius: 19, backgroundColor: "#1479E8" },
  userDotOuter: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: "#1479E8", alignItems: "center", justifyContent: "center", elevation: 3 },
  userDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#1479E8" },
  transitMarker: { minWidth: 27, height: 27, borderRadius: 14, borderWidth: 2, borderColor: "#FFFFFF", alignItems: "center", justifyContent: "center", elevation: 3 },
  savedRouteMarker: { backgroundColor: "#6857CE" },
  favouriteMarker: { backgroundColor: "#DE6B48" },
  transitMarkerText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
});
