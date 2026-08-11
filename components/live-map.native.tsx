import MapView, { Marker, Polyline } from "react-native-maps";
import { StyleSheet } from "react-native";

export type MapPoint = { latitude: number; longitude: number };
export type LiveMapProps = { path: MapPoint[]; vehicles: (MapPoint & { busNumber: string; routeCode: string })[]; region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number } };

export function LiveMap({ path, vehicles, region }: LiveMapProps) {
  return <MapView style={styles.map} initialRegion={region}>{path.length ? <Polyline coordinates={path} strokeColor="#1479E8" strokeWidth={4} /> : null}{vehicles.map((vehicle) => <Marker key={vehicle.busNumber} coordinate={{ latitude: vehicle.latitude, longitude: vehicle.longitude }} title={vehicle.busNumber} description={`${vehicle.routeCode} · Portal live position`} pinColor="#1479E8" />)}</MapView>;
}
const styles = StyleSheet.create({ map: { flex: 1 } });
