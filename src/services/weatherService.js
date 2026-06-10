import { OPEN_METEO_URL, OPEN_METEO_GEO_URL, NOMINATIM_URL } from '../constants/config';
import { getFromCache, saveToCache } from './cacheService';

const CURRENT_PARAMS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'weather_code',
  'wind_speed_10m',
  'wind_direction_10m',
  'surface_pressure',
  'precipitation',
  'is_day',
].join(',');

const DAILY_PARAMS = [
  'temperature_2m_max',
  'temperature_2m_min',
  'weather_code',
  'uv_index_max',
  'sunrise',
  'sunset',
].join(',');

const HOURLY_PARAMS = [
  'temperature_2m',
  'precipitation_probability',
  'weather_code',
  'is_day',
].join(',');

export const fetchWeatherByCoords = async (lat, lon) => {
  const cached = await getFromCache(lat, lon);
  if (cached) return { ...cached.data, _fromCache: true, _cachedAt: cached.cachedAt };

  const url =
    `${OPEN_METEO_URL}?latitude=${lat}&longitude=${lon}` +
    `&current=${CURRENT_PARAMS}` +
    `&daily=${DAILY_PARAMS}` +
    `&hourly=${HOURLY_PARAMS}` +
    `&timezone=auto&forecast_days=7`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Erreur lors de la récupération des données météo');
  const data = await response.json();
  await saveToCache(lat, lon, data);
  return data;
};

export const reverseGeocode = async (lat, lon) => {
  try {
    const url = `${NOMINATIM_URL}?lat=${lat}&lon=${lon}&format=json&accept-language=fr`;
    const response = await fetch(url, { headers: { 'User-Agent': 'MeteoApp/1.0' } });
    if (!response.ok) return { name: 'Ma position', country: '' };
    const data = await response.json();
    const addr = data.address || {};
    const name =
      addr.city || addr.town || addr.village || addr.county || 'Ma position';
    return { name, country: addr.country_code?.toUpperCase() || '' };
  } catch {
    return { name: 'Ma position', country: '' };
  }
};

export const searchCities = async (query) => {
  const url = `${OPEN_METEO_GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=fr&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Erreur réseau');
  const data = await response.json();
  return data.results || [];
};