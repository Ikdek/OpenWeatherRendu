import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'search_history';
const MAX = 5;

export const getHistory = async () => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

export const addToHistory = async (city) => {
  try {
    const existing = await getHistory();
    const entry = {
      latitude: city.latitude,
      longitude: city.longitude,
      name: city.name,
      country: city.country || city.country_code || '',
      admin1: city.admin1 || '',
      id: city.id,
    };
    const filtered = existing.filter(
      (c) => !(c.name === entry.name && c.country === entry.country)
    );
    await AsyncStorage.setItem(KEY, JSON.stringify([entry, ...filtered].slice(0, MAX)));
  } catch {}
};

export const clearHistory = async () => {
  try { await AsyncStorage.removeItem(KEY); } catch {}
};
