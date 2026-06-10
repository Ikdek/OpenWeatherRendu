import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getWMOIconName } from '../utils/helpers';

export default function WeatherIcon({ code, isDay = 1, size = 48, color = '#FFFFFF' }) {
  return (
    <MaterialCommunityIcons
      name={getWMOIconName(code, isDay)}
      size={size}
      color={color}
    />
  );
}