import { forwardRef, useImperativeHandle, useRef } from "react";
import MapView, { Marker, Polyline } from "react-native-maps";
import { StyleSheet } from "react-native";

export type MapPoint = { latitude: number; longitude: number };
export type MapRegion = MapPoint & { latitudeDelta: number; longitudeDelta: number };
export type LiveMapHandle = { animateToRegion: (region: MapRegion, duration?: number) => void };
export type LiveMapProps = { path: MapPoint[]; vehicles: (MapPoint & { busNumber: string; routeCode: string })[]; region: MapRegion; selectedBusNumber?: string | null; onVehiclePress?: (busNumber: string) => void; userLocation?: MapPoint | null };

export const LiveMap = forwardRef<LiveMapHandle, LiveMapProps>(function LiveMap({ path, vehicles, region, selectedBusNumber, onVehiclePress, userLocation }, ref) {
  const mapRef = useRef<MapView>(null);
  useImperativeHandle(ref, () => ({ animateToRegion: (nextRegion, duration = 550) => mapRef.current?.animateToRegion(nextRegion, duration) }), []);
  return <MapView ref={mapRef} style={styles.map} initialRegion={region} showsUserLocation={Boolean(userLocation)}>{path.length ? <Polyline coordinates={path} strokeColor="#1479E8" strokeWidth={4} /> : null}{vehicles.map((vehicle) => <Marker key={vehicle.busNumber} coordinate={{ latitude: vehicle.latitude, longitude: vehicle.longitude }} title={vehicle.busNumber} description={`${vehicle.routeCode} · Live portal position`} pinColor={selectedBusNumber === vehicle.busNumber ? "#E38216" : "#1479E8"} onPress={() => onVehiclePress?.(vehicle.busNumber)} />)}</MapView>;
});

const styles = StyleSheet.create({ map: { flex: 1 } });
