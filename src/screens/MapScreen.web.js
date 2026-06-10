import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { getFavorites } from '../services/favoritesService';
import { fetchWeatherByCoords } from '../services/weatherService';
import { convertTemp, getWMODescription } from '../utils/helpers';
import { buildMapHTML } from '../utils/mapHtml';
import { MAJOR_CITIES } from '../constants/majorCities';
import { useSettings } from '../context/SettingsContext';

// On web (Expo Web / React Native Web), we're running in a real browser,
// so we can use React.createElement with native HTML elements like <iframe>.
const IFrame = (props) => React.createElement('iframe', props);

function GlassOverlay({ style, children, pointerEvents }) {
  return (
    <View style={[glass.wrapper, style, pointerEvents ? { pointerEvents } : null]}>
      <BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={glass.tint} />
      <View style={glass.highlight} />
      {children}
    </View>
  );
}

export default function MapScreen({ navigation }) {
  const { unit } = useSettings();
  const iframeRef = useRef(null);

  const [userLocation, setUserLocation] = useState(null);
  const [markers, setMarkers]           = useState(null);
  const [favCount, setFavCount]         = useState(0);
  const [loading, setLoading]           = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        setLoading(true);
        setMarkers(null);
        try {
          let coords = null;
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            coords = loc.coords;
            if (active) setUserLocation(coords);
          }
          const favs = await getFavorites();
          if (!active) return;
          setFavCount(favs.length);
          const results = await Promise.allSettled(favs.map(f => fetchWeatherByCoords(f.lat, f.lon)));
          if (!active) return;
          const built = favs.map((city, i) => {
            const w = results[i].status === 'fulfilled' ? results[i].value : null;
            return {
              lat: city.lat, lon: city.lon, name: city.name,
              region: [city.admin1, city.country].filter(Boolean).join(', '),
              code: w ? w.current.weather_code : 3,
              temp: w ? String(convertTemp(w.current.temperature_2m, unit)) : '--',
              desc: w ? getWMODescription(w.current.weather_code) : '',
              country: city.country || '', admin1: city.admin1 || '', cityId: city.id || null,
            };
          });
          if (active) setMarkers(built);
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => { active = false; };
    }, [unit])
  );

  const htmlContent = useMemo(() => {
    if (markers === null) return null;
    const cities = MAJOR_CITIES.filter(c =>
      !markers.some(m => Math.abs(m.lat - c.lat) < 0.8 && Math.abs(m.lon - c.lon) < 0.8)
    );
    return buildMapHTML(
      markers,
      userLocation ? userLocation.latitude : null,
      userLocation ? userLocation.longitude : null,
      cities
    );
  }, [markers, userLocation]);

  // Listen to postMessage events from the iframe
  useEffect(() => {
    const handler = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'navigate') {
          navigation.navigate('Detail', {
            lat: data.lat, lon: data.lon, name: data.name,
            country: data.country || '', admin1: data.admin1 || '',
            cityId: data.cityId || null,
          });
        }
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [navigation]);

  const centerOnUser = () => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ type: 'centerUser' }), '*'
    );
  };

  return (
    <View style={styles.root}>
      {htmlContent && (
        <IFrame
          ref={iframeRef}
          srcDoc={htmlContent}
          title="Carte météo"
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            width: '100%', height: '100%',
            border: 'none',
          }}
        />
      )}

      <SafeAreaView style={[styles.headerArea, { pointerEvents: 'box-none' }]}>
        <GlassOverlay style={styles.headerCard} pointerEvents="none">
          <View style={styles.headerRow}>
            <MaterialCommunityIcons name="map-outline" size={20} color="rgba(255,255,255,0.75)" style={{ marginRight: 8 }} />
            <Text style={styles.headerTitle}>Carte météo</Text>
            {loading ? (
              <ActivityIndicator size="small" color="rgba(255,255,255,0.5)" style={{ marginLeft: 10 }} />
            ) : favCount > 0 ? (
              <View style={styles.badge}><Text style={styles.badgeText}>{favCount}</Text></View>
            ) : null}
          </View>
        </GlassOverlay>
      </SafeAreaView>

      {userLocation && !loading && (
        <TouchableOpacity style={styles.centerBtn} onPress={centerOnUser} activeOpacity={0.8}>
          <GlassOverlay style={styles.centerBtnGlass}>
            <MaterialCommunityIcons name="crosshairs-gps" size={22} color="#fff" style={{ padding: 12 }} />
          </GlassOverlay>
        </TouchableOpacity>
      )}

      {!loading && favCount === 0 && (
        <GlassOverlay style={styles.emptyCard} pointerEvents="none">
          <View style={styles.emptyBody}>
            <MaterialCommunityIcons name="star-plus-outline" size={28} color="rgba(255,255,255,0.45)" style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>Aucune ville favorite</Text>
            <Text style={styles.emptyText}>
              Ajoutez des villes en favoris depuis leur page de détail pour les voir sur la carte.
            </Text>
          </View>
        </GlassOverlay>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:  { flex: 1, backgroundColor: '#0D1421' },
  headerArea: { position: 'absolute', top: 0, left: 0, right: 0 },
  headerCard: { marginHorizontal: 16, marginTop: 8, borderRadius: 18 },
  headerRow:  { flexDirection: 'row', alignItems: 'center', padding: 14 },
  headerTitle:{ fontSize: 17, fontWeight: '700', color: '#fff', flex: 1 },
  badge:     { backgroundColor: 'rgba(255,200,50,0.18)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,200,50,0.3)' },
  badgeText: { fontSize: 12, fontWeight: '700', color: 'rgba(255,200,50,0.9)' },
  centerBtn:      { position: 'absolute', bottom: 32, right: 16, borderRadius: 28, overflow: 'hidden' },
  centerBtnGlass: { borderRadius: 28, overflow: 'hidden' },
  emptyCard:  { position: 'absolute', bottom: 24, left: 16, right: 16, borderRadius: 20 },
  emptyBody:  { padding: 20, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 6 },
  emptyText:  { fontSize: 13, color: 'rgba(255,255,255,0.45)', textAlign: 'center', lineHeight: 20 },
});

const glass = StyleSheet.create({
  wrapper:   { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)' },
  tint:      { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.055)' },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.28)' },
});
