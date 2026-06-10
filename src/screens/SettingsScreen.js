import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSettings } from '../context/SettingsContext';
import GlassCard from '../components/GlassCard';

const GRADIENT = ['#1B2740', '#243354', '#1B2740'];

function SettingRow({ icon, label, children }) {
  return (
    <View style={styles.row}>
      <MaterialCommunityIcons name={icon} size={20} color="rgba(255,255,255,0.55)" style={styles.rowIcon} />
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const { unit, toggleUnit } = useSettings();

  const handleClearCache = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((k) => k.startsWith('wc_'));
      if (cacheKeys.length === 0) {
        Alert.alert('Cache vide', 'Aucune donnée en cache.');
        return;
      }
      await AsyncStorage.multiRemove(cacheKeys);
      Alert.alert('Cache vidé', `${cacheKeys.length} entrée(s) supprimée(s).`);
    } catch {
      Alert.alert('Erreur', 'Impossible de vider le cache.');
    }
  };

  const handleClearHistory = async () => {
    await AsyncStorage.removeItem('search_history');
    Alert.alert('Historique effacé');
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={GRADIENT} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Paramètres</Text>

          {/* Unités */}
          <Text style={styles.sectionTitle}>AFFICHAGE</Text>
          <GlassCard style={styles.card}>
            <SettingRow icon="thermometer" label="Unité de température">
              <TouchableOpacity style={styles.unitToggle} onPress={toggleUnit} activeOpacity={0.7}>
                <Text style={[styles.unitOption, unit === 'C' && styles.unitActive]}>°C</Text>
                <Text style={styles.unitSep}>|</Text>
                <Text style={[styles.unitOption, unit === 'F' && styles.unitActive]}>°F</Text>
              </TouchableOpacity>
            </SettingRow>
          </GlassCard>

          {/* Données */}
          <Text style={styles.sectionTitle}>DONNÉES</Text>
          <GlassCard style={styles.card} padding={0}>
            <TouchableOpacity style={styles.actionRow} onPress={handleClearCache} activeOpacity={0.7}>
              <MaterialCommunityIcons name="database-off-outline" size={20} color="rgba(255,255,255,0.55)" style={styles.rowIcon} />
              <Text style={styles.rowLabel}>Vider le cache météo</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color="rgba(255,255,255,0.25)" />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={styles.actionRow} onPress={handleClearHistory} activeOpacity={0.7}>
              <MaterialCommunityIcons name="history" size={20} color="rgba(255,255,255,0.55)" style={styles.rowIcon} />
              <Text style={styles.rowLabel}>Effacer l'historique de recherche</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color="rgba(255,255,255,0.25)" />
            </TouchableOpacity>
          </GlassCard>

          {/* Crédits */}
          <Text style={styles.sectionTitle}>CRÉDITS</Text>
          <GlassCard style={styles.card}>
            <View style={styles.creditRow}>
              <MaterialCommunityIcons name="weather-partly-cloudy" size={18} color="rgba(255,255,255,0.5)" />
              <View style={styles.creditText}>
                <Text style={styles.creditName}>Open-Meteo</Text>
                <Text style={styles.creditDesc}>Données météo — open-meteo.com</Text>
              </View>
            </View>
            <View style={[styles.creditRow, { marginTop: 14 }]}>
              <MaterialCommunityIcons name="map-search-outline" size={18} color="rgba(255,255,255,0.5)" />
              <View style={styles.creditText}>
                <Text style={styles.creditName}>Nominatim / OpenStreetMap</Text>
                <Text style={styles.creditDesc}>Géocodage inverse — nominatim.org</Text>
              </View>
            </View>
          </GlassCard>

          <Text style={styles.version}>Météo App · v1.0.0</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1 },
  safeArea:{ flex: 1 },

  title:        { fontSize: 28, fontWeight: '700', color: '#fff', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.3, paddingHorizontal: 20, marginBottom: 10 },

  card: { marginHorizontal: 20, marginBottom: 24 },

  row:     { flexDirection: 'row', alignItems: 'center' },
  rowIcon: { marginRight: 12 },
  rowLabel:{ flex: 1, fontSize: 15, color: '#fff' },

  actionRow:{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14 },
  separator:{ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 18 },

  unitToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.15)' },
  unitOption: { fontSize: 14, color: 'rgba(255,255,255,0.35)', fontWeight: '600' },
  unitActive: { color: '#fff' },
  unitSep:    { fontSize: 12, color: 'rgba(255,255,255,0.2)', marginHorizontal: 5 },

  creditRow:  { flexDirection: 'row', alignItems: 'flex-start' },
  creditText: { marginLeft: 12, flex: 1 },
  creditName: { fontSize: 14, fontWeight: '600', color: '#fff' },
  creditDesc: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },

  version: { textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12, marginTop: 8, paddingBottom: 32 },
});
