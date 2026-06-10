import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchWeatherByCoords, reverseGeocode, searchCities } from '../services/weatherService';
import { getFavorites } from '../services/favoritesService';
import { getHistory, addToHistory, clearHistory } from '../services/searchHistoryService';
import { getWMODescription, getWeatherGradient, convertTemp, tempUnit } from '../utils/helpers';
import { useSettings } from '../context/SettingsContext';
import WeatherEffect from '../components/WeatherEffect';
import WeatherIcon from '../components/WeatherIcon';
import GlassCard from '../components/GlassCard';
import SkeletonBlock from '../components/SkeletonBlock';

const DEFAULT_GRADIENT = ['#1B2740', '#243354', '#1B2740'];

function LocationSkeleton() {
  return (
    <GlassCard style={styles.locationCard}>
      <SkeletonBlock width={120} height={13} borderRadius={6} style={{ marginBottom: 16 }} />
      <SkeletonBlock width={80} height={64} borderRadius={10} style={{ marginBottom: 8 }} />
      <SkeletonBlock width={160} height={16} borderRadius={6} style={{ marginBottom: 6 }} />
      <SkeletonBlock width={100} height={13} borderRadius={6} />
    </GlassCard>
  );
}

function FavSkeleton() {
  return (
    <View style={styles.favCardWrapper}>
      <GlassCard style={styles.favCardFill} padding={14}>
        <SkeletonBlock width="80%" height={14} borderRadius={6} style={{ marginBottom: 10 }} />
        <SkeletonBlock width="50%" height={11} borderRadius={5} style={{ marginBottom: 8 }} />
        <SkeletonBlock width={44} height={28} borderRadius={6} />
      </GlassCard>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { unit, toggleUnit } = useSettings();

  const [locationData, setLocationData]       = useState(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError]     = useState(null);
  const [searchQuery, setSearchQuery]         = useState('');
  const [searchResults, setSearchResults]     = useState([]);
  const [searchLoading, setSearchLoading]     = useState(false);
  const [searchFocused, setSearchFocused]     = useState(false);
  const [searchHistory, setSearchHistory]     = useState([]);
  const [favorites, setFavorites]             = useState([]);
  const [favoritesWeather, setFavoritesWeather] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [refreshing, setRefreshing]           = useState(false);
  const searchTimer = useRef(null);

  const gradientColors = useMemo(() => {
    if (!locationData) return DEFAULT_GRADIENT;
    return getWeatherGradient(
      locationData.weather.current.weather_code,
      locationData.weather.current.is_day
    );
  }, [locationData?.weather.current.weather_code, locationData?.weather.current.is_day]);

  const loadLocationWeather = useCallback(async () => {
    try {
      setLocationLoading(true);
      setLocationError(null);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Géolocalisation refusée.\nActivez la localisation pour voir la météo locale.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const [weather, city] = await Promise.all([
        fetchWeatherByCoords(loc.coords.latitude, loc.coords.longitude),
        reverseGeocode(loc.coords.latitude, loc.coords.longitude),
      ]);
      setLocationData({ weather, ...city });
    } catch (err) {
      setLocationError(
        err.message.includes('Network') || err.message.includes('fetch')
          ? 'Pas de connexion réseau'
          : err.message
      );
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      setFavoritesLoading(true);
      const favs = await getFavorites();
      setFavorites(favs);
      const results = await Promise.allSettled(favs.map((c) => fetchWeatherByCoords(c.lat, c.lon)));
      setFavoritesWeather(results.map((r) => (r.status === 'fulfilled' ? r.value : null)));
    } catch {} finally { setFavoritesLoading(false); }
  }, []);

  useEffect(() => { loadLocationWeather(); }, []);
  useFocusEffect(useCallback(() => { loadFavorites(); }, [loadFavorites]));

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadLocationWeather(), loadFavorites()]);
    setRefreshing(false);
  };

  const handleSearchFocus = async () => {
    setSearchFocused(true);
    setSearchHistory(await getHistory());
  };

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (text.length < 2) { setSearchResults([]); return; }
    searchTimer.current = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchResults(await searchCities(text));
      } catch { setSearchResults([]); }
      finally { setSearchLoading(false); }
    }, 500);
  };

  const handleCitySelect = async (city) => {
    await addToHistory(city);
    setSearchQuery('');
    setSearchResults([]);
    setSearchFocused(false);
    navigation.navigate('Detail', {
      lat: city.latitude,
      lon: city.longitude,
      name: city.name,
      country: city.country || city.country_code || '',
      admin1: city.admin1 || '',
      cityId: city.id ? String(city.id) : null,
    });
  };

  const isSearchMode = searchFocused || searchQuery.length > 0;
  const showHistory  = searchFocused && searchQuery.length === 0 && searchHistory.length > 0;
  const showResults  = searchQuery.length >= 2;
  const locWeather   = locationData?.weather;

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradientColors} style={StyleSheet.absoluteFill} />
      {locWeather && (
        <WeatherEffect code={locWeather.current.weather_code} isDay={locWeather.current.is_day} />
      )}

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#fff" />}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Météo</Text>
              <Text style={styles.headerSubtitle}>Vos villes en un coup d'œil</Text>
            </View>
            <TouchableOpacity style={styles.unitToggle} onPress={toggleUnit} activeOpacity={0.7}>
              <Text style={[styles.unitOption, unit === 'C' && styles.unitActive]}>°C</Text>
              <Text style={styles.unitSep}>|</Text>
              <Text style={[styles.unitOption, unit === 'F' && styles.unitActive]}>°F</Text>
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <GlassCard style={styles.searchCardWrapper} padding={0}>
            <View style={styles.searchInner}>
              <MaterialCommunityIcons name="magnify" size={18} color="rgba(255,255,255,0.45)" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher une ville"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={searchQuery}
                onChangeText={handleSearchChange}
                onFocus={handleSearchFocus}
                onBlur={() => setSearchFocused(false)}
                returnKeyType="search"
              />
              {searchLoading && (
                <MaterialCommunityIcons name="loading" size={16} color="rgba(255,255,255,0.4)" />
              )}
              {!searchLoading && (searchQuery.length > 0 || searchFocused) && (
                <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); setSearchFocused(false); }}>
                  <MaterialCommunityIcons name="close" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              )}
            </View>
          </GlassCard>

          {/* Search history */}
          {isSearchMode && showHistory && (
            <GlassCard style={styles.marginH} padding={0}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyTitle}>RECHERCHES RÉCENTES</Text>
                <TouchableOpacity onPress={async () => { await clearHistory(); setSearchHistory([]); }}>
                  <Text style={styles.historyClear}>Effacer</Text>
                </TouchableOpacity>
              </View>
              {searchHistory.map((city, i) => (
                <TouchableOpacity
                  key={`${city.latitude}-${city.longitude}`}
                  style={[styles.resultItem, i < searchHistory.length - 1 && styles.resultBorder]}
                  onPress={() => handleCitySelect(city)}
                >
                  <MaterialCommunityIcons name="history" size={15} color="rgba(255,255,255,0.3)" style={{ marginRight: 10, marginTop: 1 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultCity}>{city.name}</Text>
                    <Text style={styles.resultCountry}>{city.admin1 ? `${city.admin1}, ` : ''}{city.country || ''}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </GlassCard>
          )}

          {/* Search results */}
          {isSearchMode && showResults && (
            <GlassCard style={styles.marginH} padding={0}>
              {!searchLoading && searchResults.length === 0 && (
                <Text style={styles.noResultsText}>Aucune ville trouvée</Text>
              )}
              {searchResults.map((city, i) => (
                <TouchableOpacity
                  key={`${city.latitude}-${city.longitude}-${i}`}
                  style={[styles.resultItem, i < searchResults.length - 1 && styles.resultBorder]}
                  onPress={() => handleCitySelect(city)}
                >
                  <MaterialCommunityIcons name="map-marker-outline" size={15} color="rgba(255,255,255,0.3)" style={{ marginRight: 10, marginTop: 1 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultCity}>{city.name}</Text>
                    <Text style={styles.resultCountry}>{city.admin1 ? `${city.admin1}, ` : ''}{city.country || city.country_code || ''}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </GlassCard>
          )}

          {/* Home content */}
          {!isSearchMode && (
            <>
              {/* Location card */}
              {locationLoading ? (
                <LocationSkeleton />
              ) : locationError ? (
                <GlassCard style={styles.locationCard}>
                  <View style={styles.locationHeader}>
                    <MaterialCommunityIcons name="crosshairs-gps" size={14} color="rgba(255,255,255,0.5)" style={styles.locationPin} />
                    <Text style={styles.locationLabel}>Ma position</Text>
                  </View>
                  <Text style={styles.errorText}>{locationError}</Text>
                  <TouchableOpacity style={styles.retryBtn} onPress={loadLocationWeather}>
                    <Text style={styles.retryText}>Réessayer</Text>
                  </TouchableOpacity>
                </GlassCard>
              ) : locationData ? (
                <GlassCard style={styles.locationCard}>
                  <View style={styles.locationHeader}>
                    <MaterialCommunityIcons name="crosshairs-gps" size={14} color="rgba(255,255,255,0.5)" style={styles.locationPin} />
                    <Text style={styles.locationLabel}>Ma position</Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('Detail', {
                      lat: locWeather.latitude,
                      lon: locWeather.longitude,
                      name: locationData.name,
                      country: locationData.country,
                      admin1: '',
                      cityId: null,
                    })}
                  >
                    <Text style={styles.locationCity}>
                      {locationData.name}{locationData.country ? `, ${locationData.country}` : ''}
                    </Text>
                    <View style={styles.weatherMainRow}>
                      <Text style={styles.locationTemp}>
                        {convertTemp(locWeather.current.temperature_2m, unit)}°
                      </Text>
                      <WeatherIcon code={locWeather.current.weather_code} isDay={locWeather.current.is_day} size={72} color="rgba(255,255,255,0.92)" />
                    </View>
                    <Text style={styles.weatherDesc}>{getWMODescription(locWeather.current.weather_code)}</Text>
                    <Text style={styles.feelsLike}>
                      Ressenti : {convertTemp(locWeather.current.apparent_temperature, unit)}{tempUnit(unit)}
                    </Text>
                    <View style={styles.minMaxRow}>
                      <Text style={styles.minMaxText}>Min {convertTemp(locWeather.daily.temperature_2m_min[0], unit)}°</Text>
                      <Text style={styles.minMaxSep}> | </Text>
                      <Text style={styles.minMaxText}>Max {convertTemp(locWeather.daily.temperature_2m_max[0], unit)}°</Text>
                    </View>
                  </TouchableOpacity>
                </GlassCard>
              ) : null}

              {/* Favorites grid */}
              <View style={styles.favoritesSection}>
                <Text style={styles.sectionTitle}>VILLES FAVORITES</Text>
                {favoritesLoading && favorites.length === 0 ? (
                  <View style={styles.favGrid}>
                    <FavSkeleton /><FavSkeleton />
                  </View>
                ) : favorites.length === 0 ? (
                  <Text style={styles.emptyText}>
                    Aucune ville favorite.{'\n'}Ajoutez-en depuis la page de détail !
                  </Text>
                ) : (
                  <View style={styles.favGrid}>
                    {favorites.map((city, index) => {
                      const w = favoritesWeather[index];
                      if (!w && favoritesLoading) {
                        return <FavSkeleton key={city.id || `${city.lat}-${city.lon}`} />;
                      }
                      return (
                        <TouchableOpacity
                          key={city.id || `${city.lat}-${city.lon}`}
                          activeOpacity={0.75}
                          onPress={() => navigation.navigate('Detail', {
                            lat: city.lat,
                            lon: city.lon,
                            name: city.name,
                            country: city.country || '',
                            admin1: city.admin1 || '',
                            cityId: city.id,
                          })}
                          style={styles.favCardWrapper}
                        >
                          <GlassCard style={styles.favCardFill} padding={14}>
                            <View style={styles.favTop}>
                              <Text style={styles.favCity} numberOfLines={1}>{city.name}</Text>
                              {w && (
                                <WeatherIcon code={w.current.weather_code} isDay={w.current.is_day} size={30} color="rgba(255,255,255,0.9)" />
                              )}
                            </View>
                            {w ? (
                              <>
                                <Text style={styles.favDesc} numberOfLines={1}>
                                  {getWMODescription(w.current.weather_code)}
                                </Text>
                                <Text style={styles.favTemp}>
                                  {convertTemp(w.current.temperature_2m, unit)}°
                                </Text>
                              </>
                            ) : (
                              <SkeletonBlock width={44} height={28} borderRadius={6} style={{ marginTop: 10 }} />
                            )}
                          </GlassCard>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:     { flex: 1 },
  safeArea: { flex: 1 },

  header:         { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerTitle:    { fontSize: 28, fontWeight: '700', color: '#fff' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.5)', marginTop: 2 },

  unitToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.15)' },
  unitOption: { fontSize: 14, color: 'rgba(255,255,255,0.35)', fontWeight: '600' },
  unitActive: { color: '#fff' },
  unitSep:    { fontSize: 12, color: 'rgba(255,255,255,0.2)', marginHorizontal: 5 },

  searchCardWrapper: { marginHorizontal: 20, marginVertical: 12, borderRadius: 14 },
  searchInner:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11 },
  searchIcon:        { marginRight: 8 },
  searchInput:       { flex: 1, fontSize: 15, color: '#fff' },

  marginH:      { marginHorizontal: 20, marginBottom: 8 },
  resultItem:   { paddingHorizontal: 16, paddingVertical: 13, flexDirection: 'row', alignItems: 'flex-start' },
  resultBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(255,255,255,0.1)' },
  resultCity:   { fontSize: 15, fontWeight: '600', color: '#fff' },
  resultCountry:{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  noResultsText:{ textAlign: 'center', padding: 20, color: 'rgba(255,255,255,0.4)', fontSize: 15 },

  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  historyTitle:  { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.35)', letterSpacing: 1 },
  historyClear:  { fontSize: 12, color: 'rgba(255,255,255,0.4)' },

  locationCard:   { marginHorizontal: 20, marginBottom: 20 },
  locationHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  locationPin:    { marginRight: 6 },
  locationLabel:  { fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  locationCity:   { fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 4 },
  weatherMainRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  locationTemp:   { fontSize: 62, fontWeight: '700', color: '#fff' },
  weatherDesc:    { fontSize: 15, color: '#fff', fontWeight: '500' },
  feelsLike:      { fontSize: 13, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  minMaxRow:      { flexDirection: 'row', marginTop: 10 },
  minMaxText:     { fontSize: 13, color: 'rgba(255,255,255,0.55)' },
  minMaxSep:      { fontSize: 13, color: 'rgba(255,255,255,0.2)' },

  errorText: { color: '#FF7070', textAlign: 'center', fontSize: 14, lineHeight: 20 },
  retryBtn:  { marginTop: 12, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '600', fontSize: 14 },

  favoritesSection: { paddingHorizontal: 20, paddingBottom: 34 },
  sectionTitle:     { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.3, marginBottom: 14 },
  emptyText:        { color: 'rgba(255,255,255,0.35)', fontSize: 14, textAlign: 'center', lineHeight: 22, paddingVertical: 20 },
  favGrid:          { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  favCardWrapper:   { width: '47%' },
  favCardFill:      { flex: 1 },
  favTop:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  favCity:          { fontSize: 15, fontWeight: '700', color: '#fff', flex: 1, marginRight: 4 },
  favDesc:          { fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 3 },
  favTemp:          { fontSize: 28, fontWeight: '700', color: '#fff', marginTop: 6 },
});
