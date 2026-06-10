import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Platform } from 'react-native';

const SIZE = 76;
const NEEDLE_H = 52;
const NEEDLE_W = 3;

export default function WindCompass({ degrees = 0, speed = 0, dirLabel = '' }) {
  const anim = useRef(new Animated.Value(degrees)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: degrees,
      tension: 28,
      friction: 7,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [degrees]);

  const rotate = anim.interpolate({
    inputRange: [-720, -360, 0, 360, 720],
    outputRange: ['-720deg', '-360deg', '0deg', '360deg', '720deg'],
  });

  return (
    <View style={styles.wrapper}>
      <View style={styles.circle}>
        <Text style={[styles.cardinal, styles.cN]}>N</Text>
        <Text style={[styles.cardinal, styles.cS]}>S</Text>
        <Text style={[styles.cardinal, styles.cE]}>E</Text>
        <Text style={[styles.cardinal, styles.cO]}>O</Text>
        <Animated.View style={[styles.needle, { transform: [{ rotate }] }]}>
          <View style={styles.tip} />
          <View style={styles.tail} />
        </Animated.View>
      </View>
      <Text style={styles.speed}>{Math.round(speed)} km/h</Text>
      <Text style={styles.dir}>{dirLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center' },
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardinal: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.38)',
  },
  cN: { top: 5 },
  cS: { bottom: 5 },
  cE: { right: 7, top: SIZE / 2 - 7 },
  cO: { left: 7, top: SIZE / 2 - 7 },
  needle: {
    position: 'absolute',
    width: NEEDLE_W,
    height: NEEDLE_H,
    alignItems: 'center',
  },
  tip: {
    width: NEEDLE_W,
    height: NEEDLE_H / 2,
    backgroundColor: '#FF5252',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  tail: {
    width: NEEDLE_W,
    height: NEEDLE_H / 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  speed: { fontSize: 15, fontWeight: '700', color: '#fff', marginTop: 8 },
  dir:   { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
});
