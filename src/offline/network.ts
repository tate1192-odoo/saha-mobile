import * as Network from 'expo-network';

export async function isOnline(): Promise<boolean> {
  try {
    const timeout = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), 1500);
    });
    const state = await Promise.race([Network.getNetworkStateAsync(), timeout]);
    if (!state) return false;
    return state.isConnected !== false && state.isInternetReachable !== false;
  } catch {
    return true;
  }
}
