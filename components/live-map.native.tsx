import MapView, { Marker, Polyline } from "react-native-maps";
import { StyleSheet } from "react-native";

export type MapPoint = { latitude: number; longitude: number };
export type LiveMapProps = { path: MapPoint[]; vehicles: (MapPoint & { busNumber: string; routeCode: string })[]; region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }; selectedBusNumber?: string | null; onVehiclePress?: (busNumber: string) => void };

export function LiveMap({ path, vehicles, region, selectedBusNumber, onVehiclePress }: LiveMapProps) {
  return <MapView style={styles.map} initialRegion={region}>{path.length ? <Polyline coordinates={path} strokeColor="#1479E8" strokeWidth={4} /> : null}{vehicles.map((vehicle) => <Marker key={vehicle.busNumber} coordinate={{ latitude: vehicle.latitude, longitude: vehicle.longitude }} title={vehicle.busNumber} description={`${vehicle.routeCode} · Live portal position`} pinColor={selectedBusNumber === vehicle.busNumber ? "#E38216" : "#1479E8"} onPress={() => onVehiclePress?.(vehicle.busNumber)} />)}</MapView>;
}
const styles = StyleSheet.create({ map: { flex: 1 } });
