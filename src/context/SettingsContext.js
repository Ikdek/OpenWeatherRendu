import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SettingsContext = createContext({ unit: 'C', toggleUnit: () => {} });

export function SettingsProvider({ children }) {
  const [unit, setUnit] = useState('C');

  useEffect(() => {
    AsyncStorage.getItem('temp_unit').then((v) => { if (v === 'C' || v === 'F') setUnit(v); });
  }, []);

  const toggleUnit = async () => {
    const next = unit === 'C' ? 'F' : 'C';
    setUnit(next);
    await AsyncStorage.setItem('temp_unit', next);
  };

  return (
    <SettingsContext.Provider value={{ unit, toggleUnit }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
