import * as Network from 'expo-network';

const vrai = (e: Network.NetworkState) => e.isConnected !== false && e.isInternetReachable !== false;

export async function enLigne(): Promise<boolean> {
  try {
    return vrai(await Network.getNetworkStateAsync());
  } catch {
    return true;
  }
}

export function ecouterReseau(f: (enLigne: boolean) => void): () => void {
  const s = Network.addNetworkStateListener((e) => f(vrai(e)));
  return () => s.remove();
}
