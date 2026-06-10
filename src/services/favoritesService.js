import AsyncStorage from '@react-native-async-storage/async-storage';

const FAVORITES_KEY = 'weather_favorites';

export const getFavorites = async () => {
  try {
    const data = await AsyncStorage.getItem(FAVORITES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const addFavorite = async (city) => {
  const favorites = await getFavorites();
  if (!favorites.some((f) => f.id === city.id)) {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites, city]));
  }
};

export const removeFavorite = async (cityId) => {
  const favorites = await getFavorites();
  await AsyncStorage.setItem(
    FAVORITES_KEY,
    JSON.stringify(favorites.filter((f) => f.id !== cityId))
  );
};

export const isFavorite = async (cityId) => {
  const favorites = await getFavorites();
  return favorites.some((f) => f.id === cityId);
};
