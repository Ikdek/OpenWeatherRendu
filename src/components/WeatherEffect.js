import React, { useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { View, Animated, Easing, StyleSheet, useWindowDimensions, AppState, Platform } from 'react-native';

const ND = Platform.OS !== 'web';
import { getWeatherEffect } from '../utils/helpers';

// ─── Hook: pause / resume animations on app background ────────────────────────

function useAnimationGroup(factory) {
  const animRef = useRef(null);
  const appState = useRef(AppState.currentState);

  const start = useCallback(() => {
    if (animRef.current) animRef.current.stop();
    animRef.current = factory();
    animRef.current.start();
  }, [factory]);

  useEffect(() => {
    start();

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'inactive') {
        animRef.current?.stop();
      } else if (appState.current !== 'active' && next === 'active') {
        start();
      }
      appState.current = next;
    });

    return () => {
      animRef.current?.stop();
      sub.remove();
    };
  }, [start]);
}

// ─── Rain ─────────────────────────────────────────────────────────────────────

const RainDrop = memo(({ screenWidth, screenHeight }) => {
  const x       = useRef(Math.random() * screenWidth).current;
  const initY   = useRef(Math.random() * (screenHeight + 60) - 60).current;
  const speed   = useRef(650 + Math.random() * 450).current;
  const opacity = useRef(0.22 + Math.random() * 0.35).current;
  const width   = useRef(1 + Math.random()).current;
  const height  = useRef(10 + Math.random() * 9).current;
  const translateY = useRef(new Animated.Value(initY)).current;

  useAnimationGroup(
    useCallback(() => {
      const totalDist = screenHeight + 120;
      const distToBot = screenHeight + 60 - initY;
      const firstDur  = (distToBot / totalDist) * speed;
      return Animated.sequence([
        Animated.timing(translateY, {
          toValue: screenHeight + 60,
          duration: firstDur,
          useNativeDriver: ND,
          easing: Easing.linear,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(translateY, { toValue: -60, duration: 0, useNativeDriver: ND }),
            Animated.timing(translateY, {
              toValue: screenHeight + 60,
              duration: speed,
              useNativeDriver: ND,
              easing: Easing.linear,
            }),
          ])
        ),
      ]);
    }, [])
  );

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: 0,
        width,
        height,
        borderRadius: 1,
        backgroundColor: `rgba(130,195,255,${opacity})`,
        transform: [{ translateY }, { skewX: '-8deg' }],
      }}
    />
  );
});

function RainEffect({ screenWidth, screenHeight, count = 34 }) {
  const drops = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {drops.map(i => <RainDrop key={i} screenWidth={screenWidth} screenHeight={screenHeight} />)}
    </View>
  );
}

// ─── Snow ─────────────────────────────────────────────────────────────────────

const SnowFlake = memo(({ screenWidth, screenHeight }) => {
  const x        = useRef(Math.random() * screenWidth).current;
  const initY    = useRef(Math.random() * (screenHeight + 40) - 40).current;
  const speed    = useRef(2200 + Math.random() * 2200).current;
  const size     = useRef(3 + Math.random() * 5).current;
  const opacity  = useRef(0.45 + Math.random() * 0.4).current;
  const driftAmp = useRef(18 + Math.random() * 28).current;

  const translateY = useRef(new Animated.Value(initY)).current;
  const translateX = useRef(new Animated.Value(0)).current;

  useAnimationGroup(
    useCallback(() => {
      const totalDist = screenHeight + 80;
      const distToBot = screenHeight + 40 - initY;
      const firstDur  = (distToBot / totalDist) * speed;

      const fall = Animated.sequence([
        Animated.timing(translateY, {
          toValue: screenHeight + 40,
          duration: firstDur,
          useNativeDriver: ND,
          easing: Easing.linear,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(translateY, { toValue: -40, duration: 0, useNativeDriver: ND }),
            Animated.timing(translateY, {
              toValue: screenHeight + 40,
              duration: speed,
              useNativeDriver: ND,
              easing: Easing.linear,
            }),
          ])
        ),
      ]);

      const drift = Animated.loop(
        Animated.sequence([
          Animated.timing(translateX, {
            toValue: driftAmp,
            duration: speed * 0.55,
            useNativeDriver: ND,
            easing: Easing.inOut(Easing.sin),
          }),
          Animated.timing(translateX, {
            toValue: -driftAmp,
            duration: speed * 0.55,
            useNativeDriver: ND,
            easing: Easing.inOut(Easing.sin),
          }),
        ])
      );

      return { start: () => { fall.start(); drift.start(); }, stop: () => { fall.stop(); drift.stop(); } };
    }, [])
  );

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x,
        top: 0,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: `rgba(220,240,255,${opacity})`,
        transform: [{ translateY }, { translateX }],
      }}
    />
  );
});

function SnowEffect({ screenWidth, screenHeight, count = 18 }) {
  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {flakes.map(i => <SnowFlake key={i} screenWidth={screenWidth} screenHeight={screenHeight} />)}
    </View>
  );
}

// ─── Lightning ────────────────────────────────────────────────────────────────

function LightningFlash() {
  const opacity = useRef(new Animated.Value(0)).current;

  useAnimationGroup(
    useCallback(() => {
      let cancelled = false;
      const flash = () => {
        if (cancelled) return;
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.45, duration: 60,  useNativeDriver: ND }),
          Animated.timing(opacity, { toValue: 0,    duration: 90,  useNativeDriver: ND }),
          Animated.delay(120),
          Animated.timing(opacity, { toValue: 0.25, duration: 60,  useNativeDriver: ND }),
          Animated.timing(opacity, { toValue: 0,    duration: 180, useNativeDriver: ND }),
        ]).start(({ finished }) => {
          if (finished && !cancelled) {
            setTimeout(flash, 3500 + Math.random() * 5500);
          }
        });
      };
      const t = setTimeout(flash, 800 + Math.random() * 2500);
      return { start: () => {}, stop: () => { cancelled = true; clearTimeout(t); opacity.stopAnimation(); } };
    }, [])
  );

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(180,210,255,1)', opacity, pointerEvents: 'none' }]}
    />
  );
}

function StormEffect({ screenWidth, screenHeight }) {
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <RainEffect screenWidth={screenWidth} screenHeight={screenHeight} count={38} />
      <LightningFlash />
    </View>
  );
}

// ─── Fog ──────────────────────────────────────────────────────────────────────

const FogBand = memo(({ screenWidth, screenHeight, index }) => {
  const y       = useRef(((index + 1) / 6) * screenHeight - 50).current;
  const bandH   = useRef(50 + Math.random() * 90).current;
  const speed   = useRef(9000 + Math.random() * 7000).current;
  const peakOp  = useRef(0.06 + Math.random() * 0.09).current;

  const translateX = useRef(new Animated.Value(-screenWidth * 0.25)).current;
  const opacity    = useRef(new Animated.Value(0.02)).current;

  useAnimationGroup(
    useCallback(() =>
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: screenWidth * 0.25,
              duration: speed,
              useNativeDriver: ND,
              easing: Easing.inOut(Easing.quad),
            }),
            Animated.timing(opacity, {
              toValue: peakOp,
              duration: speed * 0.5,
              useNativeDriver: ND,
            }),
          ]),
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: -screenWidth * 0.25,
              duration: speed,
              useNativeDriver: ND,
              easing: Easing.inOut(Easing.quad),
            }),
            Animated.timing(opacity, {
              toValue: 0.02,
              duration: speed * 0.5,
              useNativeDriver: ND,
            }),
          ]),
        ])
      ), []
    )
  );

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: y,
        left: -screenWidth * 0.15,
        width: screenWidth * 1.3,
        height: bandH,
        backgroundColor: 'rgba(190,215,240,1)',
        opacity,
        transform: [{ translateX }],
      }}
    />
  );
});

function FogEffect({ screenWidth, screenHeight }) {
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {[0, 1, 2, 3, 4].map(i => (
        <FogBand key={i} index={i} screenWidth={screenWidth} screenHeight={screenHeight} />
      ))}
    </View>
  );
}

// ─── Sun ──────────────────────────────────────────────────────────────────────

function SunEffect() {
  const scale   = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.12)).current;
  const rotate  = useRef(new Animated.Value(0)).current;
  const rotateStr = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  useAnimationGroup(
    useCallback(() => {
      const pulse = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scale,   { toValue: 1.18, duration: 3000, useNativeDriver: ND }),
            Animated.timing(scale,   { toValue: 1,    duration: 3000, useNativeDriver: ND }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.22, duration: 3000, useNativeDriver: ND }),
            Animated.timing(opacity, { toValue: 0.12, duration: 3000, useNativeDriver: ND }),
          ]),
        ])
      );
      const spin = Animated.loop(
        Animated.timing(rotate, {
          toValue: 1,
          duration: 35000,
          useNativeDriver: ND,
          easing: Easing.linear,
        })
      );
      return {
        start: () => { pulse.start(); spin.start(); },
        stop:  () => { pulse.stop(); spin.stop(); },
      };
    }, [])
  );

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Animated.View
        style={{
          position: 'absolute',
          top: -120, right: -120,
          width: 340, height: 340,
          borderRadius: 170,
          backgroundColor: 'rgba(255,210,50,1)',
          opacity,
          transform: [{ scale }],
        }}
      />
      <Animated.View
        style={{
          position: 'absolute',
          top: -180, right: -180,
          width: 460, height: 460,
          borderRadius: 230,
          borderWidth: 30,
          borderColor: 'rgba(255,230,80,0.06)',
          transform: [{ rotate: rotateStr }, { scale }],
        }}
      />
    </View>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function WeatherEffect({ code, isDay }) {
  const { width, height } = useWindowDimensions();
  const effect = getWeatherEffect(code);

  if (effect === 'rain')              return <RainEffect   screenWidth={width} screenHeight={height} />;
  if (effect === 'snow')              return <SnowEffect   screenWidth={width} screenHeight={height} />;
  if (effect === 'storm')             return <StormEffect  screenWidth={width} screenHeight={height} />;
  if (effect === 'fog')               return <FogEffect    screenWidth={width} screenHeight={height} />;
  if (effect === 'sunny' && isDay)    return <SunEffect />;
  return null;
}
