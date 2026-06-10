import AsyncStorage from '@react-native-async-storage/async-storage';

const TTL = 30 * 60 * 1000; // 30 minutes

const key = (lat, lon) =>
  `wc_${parseFloat(lat).toFixed(2)}_${parseFloat(lon).toFixed(2)}`;

export const getFromCache = async (lat, lon) => {
  try {
    const raw = await AsyncStorage.getItem(key(lat, lon));
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > TTL) return null;
    return { data, cachedAt: ts };
  } catch {
    return null;
  }
};

export const saveToCache = async (lat, lon, data) => {
  try {
    await AsyncStorage.setItem(key(lat, lon), JSON.stringify({ data, ts: Date.now() }));
  } catch {}
};
