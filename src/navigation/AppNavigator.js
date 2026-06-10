import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import HomeScreen     from '../screens/HomeScreen';
import DetailScreen   from '../screens/DetailScreen';
import MapScreen      from '../screens/MapScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

const TAB_ICONS = {
  Accueil:    { focused: 'home-variant',  blur: 'home-variant-outline' },
  Carte:      { focused: 'map',           blur: 'map-outline' },
  Paramètres: { focused: 'cog',           blur: 'cog-outline' },
};

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name] ?? { focused: 'circle', blur: 'circle-outline' };
          return <MaterialCommunityIcons name={focused ? icons.focused : icons.blur} size={size} color={color} />;
        },
        tabBarActiveTintColor:   '#ffffff',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.38)',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
        tabBarStyle: {
          backgroundColor: 'rgba(10, 18, 36, 0.94)',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: 'rgba(255,255,255,0.12)',
          elevation: 0,
          ...(Platform.OS !== 'web' ? { shadowOpacity: 0 } : { boxShadow: 'none' }),
          height: 58,
          paddingTop: 6,
        },
      })}
    >
      <Tab.Screen name="Accueil"     component={HomeScreen} />
      <Tab.Screen name="Carte"       component={MapScreen} />
      <Tab.Screen name="Paramètres"  component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#1B2740' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Tabs"   component={TabNavigator} />
      <Stack.Screen name="Detail" component={DetailScreen} />
    </Stack.Navigator>
  );
}
