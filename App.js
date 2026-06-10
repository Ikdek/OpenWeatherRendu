import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Image } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import AppNavigator from './src/navigation/AppNavigator';
import { SettingsProvider } from './src/context/SettingsContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function CustomSplash({ opacity }) {
  const scale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }).start();
  }, []);

  return (
    <Animated.View style={[styles.splash, { opacity }]}>
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
        <Image
          source={require('./assets/splash-icon.png')}
          style={styles.splashIcon}
          resizeMode="contain"
        />
        <Text style={styles.splashTitle}>Météo</Text>
        <Text style={styles.splashSub}>Données météo en temps réel</Text>
      </Animated.View>
    </Animated.View>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const splashOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    SplashScreen.hideAsync();
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start(() => setSplashDone(true));
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SettingsProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <AppNavigator />
      </NavigationContainer>
      {!splashDone && <CustomSplash opacity={splashOpacity} />}
    </SettingsProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D1421',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  splashIcon:  { width: 120, height: 120, marginBottom: 20 },
  splashTitle: { fontSize: 36, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  splashSub:   { fontSize: 14, color: 'rgba(255,255,255,0.45)', marginTop: 6 },
});
