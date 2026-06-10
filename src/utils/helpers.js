// ─── Temperature units ────────────────────────────────────────────────────────

export const convertTemp = (celsius, unit) =>
  unit === 'F' ? Math.round(celsius * 9 / 5 + 32) : Math.round(celsius);

export const tempUnit = (unit) => unit === 'F' ? '°F' : '°C';

// ─── Date / time formatters ───────────────────────────────────────────────────

export const formatDay = (isoDate) => {
  if (!isoDate) return '';
  const labels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const d = new Date(isoDate + 'T12:00:00');
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Auj.";
  return labels[d.getDay()];
};

export const formatHour = (isoDateTime) => {
  if (!isoDateTime) return '';
  const t = isoDateTime.split('T')[1];
  return t ? t.substring(0, 2) + 'h' : '';
};

export const windDegreeToDirection = (deg) => {
  const dirs = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ouest', 'Ouest', 'Nord-Ouest'];
  return dirs[Math.round(deg / 45) % 8];
};

// Open-Meteo returns sunrise/sunset as local ISO strings: "2024-06-10T05:48"
export const formatTimeFromISO = (isoString) => {
  if (!isoString) return '--:--';
  const t = isoString.split('T')[1];
  return t ? t.substring(0, 5) : '--:--';
};

export const formatDateTimeFromISO = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return isNaN(date)
    ? isoString
    : date.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

export const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

// ─── WMO Weather Interpretation Codes ────────────────────────────────────────

const WMO_DESCRIPTIONS = {
  0: 'Ciel dégagé',
  1: 'Principalement dégagé',
  2: 'Partiellement nuageux',
  3: 'Nuageux',
  45: 'Brouillard',
  48: 'Brouillard givrant',
  51: 'Bruine légère',
  53: 'Bruine modérée',
  55: 'Bruine dense',
  56: 'Bruine verglaçante légère',
  57: 'Bruine verglaçante dense',
  61: 'Pluie légère',
  63: 'Pluie modérée',
  65: 'Pluie forte',
  66: 'Pluie verglaçante légère',
  67: 'Pluie verglaçante forte',
  71: 'Neige légère',
  73: 'Neige modérée',
  75: 'Neige forte',
  77: 'Grains de neige',
  80: 'Averses légères',
  81: 'Averses modérées',
  82: 'Averses violentes',
  85: 'Averses de neige légères',
  86: 'Averses de neige fortes',
  95: 'Orage',
  96: 'Orage avec grêle légère',
  99: 'Orage avec grêle forte',
};

export const getWMODescription = (code) =>
  WMO_DESCRIPTIONS[code] ?? 'Conditions inconnues';

// MaterialCommunityIcons icon names
const WMO_ICONS = {
  0:  { d: 'weather-sunny',           n: 'weather-night' },
  1:  { d: 'weather-sunny',           n: 'weather-night' },
  2:  { d: 'weather-partly-cloudy',   n: 'weather-night-partly-cloudy' },
  3:  { d: 'weather-cloudy',          n: 'weather-cloudy' },
  45: { d: 'weather-fog',             n: 'weather-fog' },
  48: { d: 'weather-fog',             n: 'weather-fog' },
  51: { d: 'weather-rainy',           n: 'weather-rainy' },
  53: { d: 'weather-rainy',           n: 'weather-rainy' },
  55: { d: 'weather-pouring',         n: 'weather-pouring' },
  56: { d: 'weather-snowy-rainy',     n: 'weather-snowy-rainy' },
  57: { d: 'weather-snowy-rainy',     n: 'weather-snowy-rainy' },
  61: { d: 'weather-rainy',           n: 'weather-rainy' },
  63: { d: 'weather-rainy',           n: 'weather-rainy' },
  65: { d: 'weather-pouring',         n: 'weather-pouring' },
  66: { d: 'weather-snowy-rainy',     n: 'weather-snowy-rainy' },
  67: { d: 'weather-snowy-rainy',     n: 'weather-snowy-rainy' },
  71: { d: 'weather-snowy',           n: 'weather-snowy' },
  73: { d: 'weather-snowy',           n: 'weather-snowy' },
  75: { d: 'weather-snowy-heavy',     n: 'weather-snowy-heavy' },
  77: { d: 'weather-snowy',           n: 'weather-snowy' },
  80: { d: 'weather-partly-rainy',    n: 'weather-partly-rainy' },
  81: { d: 'weather-rainy',           n: 'weather-rainy' },
  82: { d: 'weather-pouring',         n: 'weather-pouring' },
  85: { d: 'weather-snowy',           n: 'weather-snowy' },
  86: { d: 'weather-snowy-heavy',     n: 'weather-snowy-heavy' },
  95: { d: 'weather-lightning-rainy', n: 'weather-lightning-rainy' },
  96: { d: 'weather-hail',            n: 'weather-hail' },
  99: { d: 'weather-hail',            n: 'weather-hail' },
};

export const getWMOIconName = (code, isDay = 1) => {
  const entry = WMO_ICONS[code] ?? { d: 'weather-cloudy', n: 'weather-cloudy' };
  return isDay ? entry.d : entry.n;
};

// ─── Weather Effects ──────────────────────────────────────────────────────────

const RAIN_CODES  = [51,53,55,56,57,61,63,65,66,67,80,81,82];
const SNOW_CODES  = [71,73,75,77,85,86];
const STORM_CODES = [95,96,99];

export const getWeatherEffect = (code) => {
  if (code === 0 || code === 1)       return 'sunny';
  if (code === 2 || code === 3)       return 'cloudy';
  if (code === 45 || code === 48)     return 'fog';
  if (RAIN_CODES.includes(code))      return 'rain';
  if (SNOW_CODES.includes(code))      return 'snow';
  if (STORM_CODES.includes(code))     return 'storm';
  return 'none';
};

// ─── Weather Gradients ────────────────────────────────────────────────────────

export const getWeatherGradient = (code, isDay) => {
  if (!isDay) {
    if (STORM_CODES.includes(code))   return ['#030610', '#0B1220', '#030610'];
    if (RAIN_CODES.includes(code))    return ['#091420', '#12243A', '#091420'];
    return ['#060B18', '#0F1A30', '#060B18'];
  }
  if (code === 0 || code === 1)       return ['#1565C0', '#1976D2', '#42A5F5'];
  if (code === 2)                     return ['#1A4A8A', '#1E5A9F', '#1A4A8A'];
  if (code === 3)                     return ['#1B2D4A', '#243354', '#1B2D4A'];
  if (code === 45 || code === 48)     return ['#283A4A', '#384A5A', '#283A4A'];
  if (RAIN_CODES.includes(code))      return ['#122030', '#1C3048', '#122030'];
  if (SNOW_CODES.includes(code))      return ['#1E3A60', '#2C5082', '#1E3A60'];
  if (STORM_CODES.includes(code))     return ['#0D1421', '#151C2E', '#0D1421'];
  return ['#1B2740', '#243354', '#1B2740'];
};