import React, { useEffect, useRef } from 'react';
import { Animated, Platform } from 'react-native';

export default function SkeletonBlock({ width, height, borderRadius = 8, style }) {
  const opacity = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.55, duration: 750, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(opacity, { toValue: 0.25, duration: 750, useNativeDriver: Platform.OS !== 'web' }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: 'rgba(255,255,255,1)', opacity },
        style,
      ]}
    />
  );
}
