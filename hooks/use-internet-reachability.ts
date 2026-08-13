import * as Network from "expo-network";

/** Treat an explicitly unreachable or disconnected network as offline. */
export function useInternetReachability() {
  const network = Network.useNetworkState();
  return network.isConnected !== false && network.isInternetReachable !== false;
}
