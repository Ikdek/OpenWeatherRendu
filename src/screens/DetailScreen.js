import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchWeatherByCoords } from '../services/weatherService';
import { addFavorite, removeFavorite, isFavorite } from '../services/favoritesService';
import {
  getWMODescription,
  windDegreeToDirection,
  formatTimeFromISO,
  formatDateTimeFromISO,
  formatDay,
  formatHour,
  getWeatherGradient,
  convertTemp,
  tempUnit,
} from '../utils/helpers';
import { useSettings } from '../context/SettingsContext';
import WeatherEffect from '../components/WeatherEffect';
import WeatherIcon from '../components/WeatherIcon';
import GlassCard from '../components/GlassCard';
import SkeletonBlock from '../components/SkeletonBlock';
import TempChart from '../components/TempChart';
import WindCompass from '../components/WindCompass';

const DEFAULT_GRADIENT = ['#1B2740', '#243354', '#1B2740'];

// ─── UV gauge ─────────────────────────────────────────────────────────────────

function UVGauge({ value }) {
  if (value == null) return null;
  const v = Math.round(value);
  const label =
    v <= 2 ? 'Faible' :
    v <= 5 ? 'Modéré' :
    v <= 7 ? 'Élevé' :
    v <= 10 ? 'Très élevé' : 'Extrême';
  const color =
    v <= 2 ? '#4CAF50' :
    v <= 5 ? '#FFC107' :
    v <= 7 ? '#FF9800' :
    v <= 10 ? '#F44336' : '#9C27B0';
  const pct = `${Math.min(v / 12, 1) * 100}%`;

  return (
    <View style={styles.uvRow}>
      <MaterialCommunityIcons name="white-balance-sunny" size={20} color="rgba(255,255,255,0.55)" style={styles.detailIcon} />
      <Text style={styles.detailLabel}>Indice UV</Text>
      <View style={styles.uvRight}>
        <Text style={[styles.uvValue, { color }]}>{v} — {label}</Text>
        <View style={styles.uvTrack}>
          <View style={[styles.uvFill, { width: pct, backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function HeroSkeleton() {
  return (
    <GlassCard style={styles.card}>
      <SkeletonBlock width={160} height={14} borderRadius={6} style={{ marginBottom: 18 }} />
      <SkeletonBlock width={90} height={72} borderRadius={12} style={{ marginBottom: 8 }} />
      <SkeletonBlock width={200} height={18} borderRadius={7} style={{ marginBottom: 6 }} />
      <SkeletonBlock width={120} height={13} borderRadius={6} style={{ marginBottom: 22 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {[0, 1, 2].map(i => <SkeletonBlock key={i} width="30%" height={44} borderRadius={8} />)}
      </View>
    </GlassCard>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function DetailScreen({ route, navigation }) {
  const { lat, lon, name, country, admin1, cityId } = route.params;
  const { unit } = useSettings();
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = screenWidth - 40; // card margin 20*2, no inner padding

  const favoriteId = cityId ?? `${parseFloat(lat).toFixed(2)}_${parseFloat(lon).toFixed(2)}`;

  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorite, setFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  const gradientColors = useMemo(() => {
    if (!weather) return DEFAULT_GRADIENT;
    return getWeatherGradient(weather.current.weather_code, weather.current.is_day);
  }, [weather?.current.weather_code, weather?.current.is_day]);

  // Next 24 hourly entries from current hour
  const hourlySlice = useMemo(() => {
    if (!weather?.hourly) return [];
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const nowISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:00`;
    const from = Math.max(0, weather.hourly.time.findIndex((t) => t >= nowISO));
    return weather.hourly.time.slice(from, from + 24).map((t, i) => ({
      time: t,
      temp: weather.hourly.temperature_2m[from + i],
      precipProb: weather.hourly.precipitation_probability[from + i],
      code: weather.hourly.weather_code[from + i],
      isDay: weather.hourly.is_day[from + i],
    }));
  }, [weather]);

  const loadWeather = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setWeather(await fetchWeatherByCoords(lat, lon));
    } catch (err) {
      setError(
        err.message.includes('Network') || err.message.includes('fetch')
          ? 'Pas de connexion réseau'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }, [lat, lon]);

  useEffect(() => {
    loadWeather();
    isFavorite(favoriteId).then(setFavorite);
  }, []);

  const toggleFavorite = async () => {
    if (favLoading) return;
    setFavLoading(true);
    try {
      if (favorite) {
        await removeFavorite(favoriteId);
        setFavorite(false);
      } else {
        await addFavorite({ id: favoriteId, name, country: country || '', admin1: admin1 || '', lat, lon });
        setFavorite(true);
      }
    } finally {
      setFavLoading(false);
    }
  };

  const handleShare = async () => {
    if (!weather) return;
    const c = weather.current;
    const t = convertTemp(c.temperature_2m, unit);
    const u = tempUnit(unit);
    const desc = getWMODescription(c.weather_code).toLowerCase();
    await Share.share({
      message: `Il fait ${t}${u} et ${desc} à ${name}. Découvrez la météo avec Météo App !`,
    });
  };

  const cityLabel = [name, admin1, country].filter(Boolean).join(', ');

  // Cache age label
  const cacheLabel = useMemo(() => {
    if (!weather?._fromCache) return null;
    const mins = Math.round((Date.now() - weather._cachedAt) / 60000);
    return mins < 60 ? `Données en cache — il y a ${mins} min` : `Données en cache — il y a ${Math.round(mins / 60)}h`;
  }, [weather]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradientColors} style={StyleSheet.absoluteFill} />
      {weather && <WeatherEffect code={weather.current.weather_code} isDay={weather.current.is_day} />}

      <SafeAreaView style={styles.safeArea}>
        {/* Nav bar */}
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <MaterialCommunityIcons name="chevron-left" size={30} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.navTitle} numberOfLines={1}>{name}</Text>
          <TouchableOpacity onPress={handleShare} style={styles.navBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <MaterialCommunityIcons name="share-variant" size={22} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleFavorite} style={styles.navBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            {favLoading
              ? <ActivityIndicator size="small" color="#F5A623" />
              : <MaterialCommunityIcons name={favorite ? 'star' : 'star-outline'} size={26} color={favorite ? '#F5A623' : 'rgba(255,255,255,0.5)'} />
            }
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Skeletons while loading */}
          {loading && (
            <>
              <HeroSkeleton />
              <GlassCard style={styles.card}>
                <SkeletonBlock width={80} height={11} borderRadius={5} style={{ marginBottom: 20 }} />
                {[0, 1, 2, 3].map(i => (
                  <SkeletonBlock key={i} width="100%" height={13} borderRadius={5} style={{ marginBottom: 16 }} />
                ))}
              </GlassCard>
            </>
          )}

          {/* Error */}
          {error && !loading && (
            <GlassCard style={styles.card}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadWeather}>
                <Text style={styles.retryText}>Réessayer</Text>
              </TouchableOpacity>
            </GlassCard>
          )}

          {weather && !loading && (() => {
            const c = weather.current;
            const d = weather.daily;
            const u = tempUnit(unit);

            return (
              <>
                {/* ── Hero card ── */}
                <GlassCard style={styles.card}>
                  <Text style={styles.cityName}>{cityLabel}</Text>
                  <View style={styles.heroRow}>
                    <View style={styles.heroLeft}>
                      <Text style={styles.heroTemp}>{convertTemp(c.temperature_2m, unit)}°</Text>
                      <Text style={styles.heroDesc}>{getWMODescription(c.weather_code)}</Text>
                      <Text style={styles.heroFeels}>Ressenti {convertTemp(c.apparent_temperature, unit)}{u}</Text>
                    </View>
                    <WeatherIcon code={c.weather_code} isDay={c.is_day} size={96} color="rgba(255,255,255,0.9)" />
                  </View>
                  <View style={styles.minMaxRow}>
                    <View style={styles.minMaxItem}>
                      <MaterialCommunityIcons name="thermometer-chevron-down" size={16} color="rgba(255,255,255,0.5)" />
                      <Text style={styles.minMaxLabel}>Min</Text>
                      <Text style={styles.minMaxVal}>{convertTemp(d.temperature_2m_min[0], unit)}°</Text>
                    </View>
                    <View style={styles.minMaxDivider} />
                    <View style={styles.minMaxItem}>
                      <MaterialCommunityIcons name="thermometer-chevron-up" size={16} color="rgba(255,255,255,0.5)" />
                      <Text style={styles.minMaxLabel}>Max</Text>
                      <Text style={styles.minMaxVal}>{convertTemp(d.temperature_2m_max[0], unit)}°</Text>
                    </View>
                    <View style={styles.minMaxDivider} />
                    <View style={styles.minMaxItem}>
                      <MaterialCommunityIcons name="water-percent" size={16} color="rgba(255,255,255,0.5)" />
                      <Text style={styles.minMaxLabel}>Humidité</Text>
                      <Text style={styles.minMaxVal}>{c.relative_humidity_2m}%</Text>
                    </View>
                  </View>
                </GlassCard>

                {/* ── Température 24h (graphe) ── */}
                {hourlySlice.length > 1 && (
                  <GlassCard style={styles.card} padding={0}>
                    <Text style={[styles.sectionTitle, styles.cardPadH]}>TEMPÉRATURE 24H</Text>
                    <TempChart data={hourlySlice} unit={unit} width={chartWidth} />
                    <View style={{ height: 10 }} />
                  </GlassCard>
                )}

                {/* ── Prévisions horaires ── */}
                {hourlySlice.length > 0 && (
                  <GlassCard style={styles.card} padding={0}>
                    <Text style={[styles.sectionTitle, styles.cardPadH]}>PRÉVISIONS HORAIRES</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyScroll}>
                      {hourlySlice.map((h, i) => (
                        <View key={i} style={styles.hourlyItem}>
                          <Text style={styles.hourlyTime}>{i === 0 ? 'Maint.' : formatHour(h.time)}</Text>
                          <WeatherIcon code={h.code} isDay={h.isDay} size={22} color="rgba(255,255,255,0.85)" />
                          <Text style={styles.hourlyTemp}>{convertTemp(h.temp, unit)}°</Text>
                          {h.precipProb > 0 && (
                            <Text style={styles.hourlyPrecip}>{h.precipProb}%</Text>
                          )}
                        </View>
                      ))}
                    </ScrollView>
                    <View style={{ height: 4 }} />
                  </GlassCard>
                )}

                {/* ── 7 jours ── */}
                <GlassCard style={styles.card}>
                  <Text style={styles.sectionTitle}>PRÉVISIONS 7 JOURS</Text>
                  {d.time.map((date, i) => (
                    <View key={date} style={[styles.dayRow, i < d.time.length - 1 && styles.dayRowBorder]}>
                      <Text style={styles.dayName}>{formatDay(date)}</Text>
                      <WeatherIcon code={d.weather_code[i]} isDay={1} size={20} color="rgba(255,255,255,0.8)" />
                      <View style={styles.dayTemps}>
                        <Text style={styles.dayMin}>{convertTemp(d.temperature_2m_min[i], unit)}°</Text>
                        <View style={styles.dayBar}>
                          <View style={styles.dayBarFill} />
                        </View>
                        <Text style={styles.dayMax}>{convertTemp(d.temperature_2m_max[i], unit)}°</Text>
                      </View>
                    </View>
                  ))}
                </GlassCard>

                {/* ── Vent + détails ── */}
                <GlassCard style={styles.card}>
                  <Text style={styles.sectionTitle}>VENT & DÉTAILS</Text>
                  <View style={styles.windRow}>
                    <WindCompass
                      degrees={c.wind_direction_10m ?? 0}
                      speed={c.wind_speed_10m}
                      dirLabel={windDegreeToDirection(c.wind_direction_10m ?? 0)}
                    />
                    <View style={styles.windDetails}>
                      <View style={styles.detailRow}>
                        <MaterialCommunityIcons name="gauge" size={18} color="rgba(255,255,255,0.55)" style={styles.detailIcon} />
                        <Text style={styles.detailLabel}>Pression</Text>
                        <Text style={styles.detailValue}>{Math.round(c.surface_pressure)} hPa</Text>
                      </View>
                      <View style={styles.separator} />
                      <View style={styles.detailRow}>
                        <MaterialCommunityIcons name="weather-rainy" size={18} color="rgba(255,255,255,0.55)" style={styles.detailIcon} />
                        <Text style={styles.detailLabel}>Précipitations</Text>
                        <Text style={styles.detailValue}>{c.precipitation ?? 0} mm</Text>
                      </View>
                      <View style={styles.separator} />
                      <View style={styles.detailRow}>
                        <MaterialCommunityIcons name="weather-sunset-up" size={18} color="rgba(255,255,255,0.55)" style={styles.detailIcon} />
                        <Text style={styles.detailLabel}>Lever</Text>
                        <Text style={styles.detailValue}>{formatTimeFromISO(d.sunrise[0])}</Text>
                      </View>
                      <View style={styles.separator} />
                      <View style={styles.detailRow}>
                        <MaterialCommunityIcons name="weather-sunset-down" size={18} color="rgba(255,255,255,0.55)" style={styles.detailIcon} />
                        <Text style={styles.detailLabel}>Coucher</Text>
                        <Text style={styles.detailValue}>{formatTimeFromISO(d.sunset[0])}</Text>
                      </View>
                    </View>
                  </View>
                </GlassCard>

                {/* ── UV ── */}
                {d.uv_index_max?.[0] != null && (
                  <GlassCard style={styles.card}>
                    <Text style={styles.sectionTitle}>RAYONNEMENT</Text>
                    <UVGauge value={d.uv_index_max[0]} />
                  </GlassCard>
                )}

                {/* Footer */}
                <Text style={styles.updateText}>
                  Mise à jour : {formatDateTimeFromISO(c.time)}
                </Text>
                {cacheLabel && (
                  <Text style={styles.cacheText}>⚡ {cacheLabel}</Text>
                )}
              </>
            );
          })()}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:     { flex: 1 },
  safeArea: { flex: 1 },
  scroll:   { paddingBottom: 44 },

  navBar:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8 },
  navBtn:   { padding: 4, width: 40, alignItems: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#fff', marginHorizontal: 2 },

  card:      { marginHorizontal: 20, marginBottom: 14 },
  cardPadH:  { paddingHorizontal: 18, paddingTop: 14 },

  errorText: { color: '#FF7070', textAlign: 'center', fontSize: 14, lineHeight: 20 },
  retryBtn:  { marginTop: 14, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600', fontSize: 14 },

  cityName:  { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.55)', marginBottom: 8 },
  heroRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLeft:  { flex: 1 },
  heroTemp:  { fontSize: 72, fontWeight: '700', color: '#fff', lineHeight: 80 },
  heroDesc:  { fontSize: 16, fontWeight: '500', color: '#fff', marginTop: 2 },
  heroFeels: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },

  minMaxRow:     { flexDirection: 'row', marginTop: 20 },
  minMaxItem:    { flex: 1, alignItems: 'center' },
  minMaxLabel:   { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2, fontWeight: '500' },
  minMaxVal:     { fontSize: 18, fontWeight: '700', color: '#fff', marginTop: 2 },
  minMaxDivider: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'stretch' },

  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.38)', letterSpacing: 1.3, marginBottom: 14 },

  hourlyScroll: { paddingHorizontal: 10, paddingBottom: 12 },
  hourlyItem:   { alignItems: 'center', paddingHorizontal: 9, paddingVertical: 2, gap: 5 },
  hourlyTime:   { fontSize: 11, color: 'rgba(255,255,255,0.45)', fontWeight: '500' },
  hourlyTemp:   { fontSize: 14, fontWeight: '700', color: '#fff' },
  hourlyPrecip: { fontSize: 10, color: '#82C3FF', fontWeight: '600' },

  dayRow:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  dayRowBorder:{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.08)' },
  dayName:     { width: 36, fontSize: 13, fontWeight: '600', color: '#fff' },
  dayTemps:    { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 10, gap: 8 },
  dayMin:      { width: 30, fontSize: 12, color: 'rgba(255,255,255,0.4)', textAlign: 'right' },
  dayBar:      { flex: 1, height: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' },
  dayBarFill:  { flex: 1, backgroundColor: 'rgba(255,255,255,0.28)', borderRadius: 2 },
  dayMax:      { width: 30, fontSize: 13, fontWeight: '600', color: '#fff' },

  windRow:    { flexDirection: 'row', alignItems: 'center', gap: 20 },
  windDetails:{ flex: 1 },
  detailRow:  { flexDirection: 'row', alignItems: 'center' },
  detailIcon: { marginRight: 8 },
  detailLabel:{ flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  detailValue:{ fontSize: 13, fontWeight: '600', color: '#fff' },
  separator:  { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 9 },

  uvRow:   { flexDirection: 'row', alignItems: 'center' },
  uvRight: { flex: 1 },
  uvValue: { fontSize: 13, fontWeight: '600', marginBottom: 5 },
  uvTrack: { height: 5, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' },
  uvFill:  { height: 5, borderRadius: 3 },

  updateText: { textAlign: 'center', color: 'rgba(255,255,255,0.22)', fontSize: 12, marginTop: 4 },
  cacheText:  { textAlign: 'center', color: 'rgba(255,200,80,0.55)', fontSize: 11, marginTop: 4 },
});
