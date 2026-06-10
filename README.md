# Météo — Application React Native / Expo

Application météo cross-platform développée avec **Expo SDK 56** et **React Native 0.85**. Elle utilise exclusivement des APIs gratuites et sans clé : **Open-Meteo** pour les données météo et **Nominatim/OpenStreetMap** pour la géolocalisation inverse.

---

## Compatibilité

| Plateforme | Support |
|---|---|
| iOS | via Expo Go |
| Android | via Expo Go |
| Web (navigateur) | via `expo start --web` |

---

## Fonctionnalités

### Écran d'accueil

- Météo en temps réel à la position GPS actuelle (géolocalisation inverse via Nominatim)
- Recherche de villes avec autocomplétion (Open-Meteo Geocoding API, résultats en français)
- Historique des 5 dernières recherches (persisté localement)
- Grille de villes favorites avec météo en direct (température + code WMO)
- Indicateur de cache : affiche l'heure des dernières données servies depuis le cache
- Pull-to-refresh pour forcer le rechargement
- Effets météo animés en arrière-plan selon les conditions actuelles

### Écran de détail

- Température actuelle, ressenti thermique, min/max du jour, humidité relative
- Graphique SVG des températures sur 24 h (courbe de Bézier lissée)
- Défilement horizontal des prévisions horaires sur 24 h (icône + température + probabilité de précipitations)
- Prévisions sur 7 jours (icône WMO, min/max)
- Boussole animée avec vitesse (km/h) et direction cardinale du vent
- Jauge UV avec niveau coloré (faible → extrême)
- Données secondaires : pression atmosphérique (hPa), précipitations (mm), lever et coucher du soleil
- Bouton de partage natif (Share API)
- Bouton favori (ajout / retrait persisté)

### Onglet Carte

- Carte interactive **Leaflet.js** sur tuiles CartoDB Dark Matter (thème sombre, sans clé API)
- **Marqueurs favoris** : épingle avec icône météo WMO + température actuelle + nom de la ville
- **30 grandes villes mondiales** : épingles légères avec nom uniquement (dé-dupliquées si une favorite est à moins de ~80 km)
- Point GPS animé (pulsation bleue) pour la position actuelle de l'utilisateur
- Popup au clic sur chaque marqueur : nom, région, description météo, température, bouton « Voir les détails »
- Ajustement automatique du zoom pour englober toutes les villes favorites + la position GPS
- Bouton flottant de recentrage sur la position GPS
- Message d'invite si aucune favorite n'est ajoutée
- **Cross-platform** : `react-native-webview` sur iOS/Android, `<iframe>` natif sur web

### Paramètres

- Bascule °C / °F (persistée via AsyncStorage, appliquée globalement dans l'app)
- Vider le cache météo (suppression de toutes les entrées AsyncStorage)
- Effacer l'historique de recherche
- Crédits des sources de données et de la stack technique

### Interface commune

- Thème **100 % sombre** (`#0D1421` comme couleur de fond)
- Style **glassmorphism** : `BlurView` + teinte translucide + liseré supérieur lumineux sur chaque carte
- Effets météo animés (React Native Animated API) :
  - **Pluie** : gouttes inclinées qui tombent en boucle
  - **Neige** : flocons avec dérive latérale sinusoïdale
  - **Orage** : pluie dense + éclairs aléatoires
  - **Brouillard** : bandes translucides glissantes
  - **Soleil** : halo pulsant + anneau en rotation lente
- Animations mises en **pause automatique** quand l'app passe en arrière-plan (`AppState`)
- Splash screen animé (Expo SplashScreen)
- Squelettes de chargement animés (`SkeletonBlock`)

---

## Stack technique

| Domaine | Librairie | Version |
|---|---|---|
| Framework | Expo / React Native | SDK 56 / RN 0.85 |
| Navigation | `@react-navigation/native-stack` + `@react-navigation/bottom-tabs` | 7.x |
| Météo & géocodage | Open-Meteo + Nominatim/OSM | — |
| Carte (mobile) | `react-native-webview` + Leaflet.js 1.9.4 | 13.x |
| Carte (web) | `<iframe>` natif + Leaflet.js 1.9.4 | — |
| Tuiles carto | CartoDB Dark Matter (OpenStreetMap) | — |
| Graphique | `react-native-svg` (courbe de Bézier SVG) | 15.x |
| Icônes | `@expo/vector-icons` → MaterialCommunityIcons | 15.x |
| Animations | React Native Animated API | — |
| UI blur | `expo-blur` (BlurView) | 56.x |
| Dégradés | `expo-linear-gradient` | 56.x |
| Persistance | `@react-native-async-storage/async-storage` | 2.x |
| Géolocalisation | `expo-location` | 56.x |
| Zones sûres | `react-native-safe-area-context` | 5.x |
| Bundler (web) | Metro + `resolver.resolveRequest` personnalisé | — |

---

## Installation

```bash
# Cloner le projet
git clone <url-du-repo>
cd OpenWeatherRendu

# Installer les dépendances
npm install

# Lancer l'application
npm start
```

> **Aucune clé API requise.** L'application utilise exclusivement des APIs gratuites.

### Lancer sur chaque plateforme

```bash
# Dans le terminal Expo, appuyer sur :
#   i  → simulateur iOS
#   a  → émulateur Android
#   w  → navigateur web

# Ou avec les commandes dédiées :
npm run ios
npm run android
npm run web
```

Pour iOS et Android physiques, scanner le QR code avec l'application **[Expo Go](https://expo.dev/client)**.

### Permissions requises

| Permission | Utilisation |
|---|---|
| `NSLocationWhenInUseUsageDescription` (iOS) | Météo et carte à la position actuelle |
| `ACCESS_FINE_LOCATION` (Android) | Météo et carte à la position actuelle |

Les permissions sont déclarées dans `app.json` et demandées à l'exécution via `expo-location`.

---

## Architecture technique

### Cache météo

Les données météo sont mises en cache dans AsyncStorage avec un TTL de **30 minutes**. La clé est dérivée des coordonnées arrondies à 2 décimales (`~1 km`). L'écran d'accueil affiche un indicateur discret quand les données sont servies depuis le cache.

### Carte cross-platform

La même logique Leaflet est embarquée dans un template HTML (`src/utils/mapHtml.js`) utilisé par les deux implémentations :

- **iOS / Android** → `react-native-webview` charge le HTML via `source={{ html }}`. Les messages entre la carte et React Native transitent par `ReactNativeWebView.postMessage`.
- **Web** → un `<iframe srcDoc={html}>` charge le même HTML. Les messages transitent par `window.postMessage`.

Metro redirige `react-native-webview` vers un shim silencieux sur web (`src/utils/webViewNoop.js`) pour éviter l'erreur de console « does not support this platform ».

### Fichiers platform-specific

Metro résout `MapScreen.web.js` sur le web et `MapScreen.js` sur iOS/Android, grâce à la convention de suffixe `.web.js`.

### Animations

`useNativeDriver` est activé sur iOS/Android (`Platform.OS !== 'web'`) pour déléguer les animations au thread natif. Sur web, il est désactivé automatiquement car le module natif n'existe pas.

---

## Structure du projet

```
├── app.json                    # Configuration Expo (nom, permissions, splash)
├── metro.config.js             # Résolution custom : webview → noop sur web
├── index.js                    # Point d'entrée
└── src/
    ├── components/
    │   ├── GlassCard.js        # Carte glassmorphism réutilisable (BlurView)
    │   ├── SkeletonBlock.js    # Bloc de chargement animé (fade in/out)
    │   ├── TempChart.js        # Graphique SVG des températures 24 h
    │   ├── WeatherEffect.js    # Effets animés : pluie, neige, orage, brouillard, soleil
    │   ├── WeatherIcon.js      # Icône météo selon le code WMO (MaterialCommunityIcons)
    │   └── WindCompass.js      # Boussole animée (aiguille + vitesse + direction)
    ├── constants/
    │   ├── config.js           # URLs des APIs (Open-Meteo, Nominatim)
    │   └── majorCities.js      # 30 grandes villes mondiales pour la carte
    ├── context/
    │   └── SettingsContext.js  # Contexte global React : unité °C/°F persistée
    ├── navigation/
    │   └── AppNavigator.js     # Stack (Tabs + Détail) + Bottom Tabs (3 onglets)
    ├── screens/
    │   ├── HomeScreen.js       # Accueil : GPS, recherche, favoris, cache
    │   ├── DetailScreen.js     # Détail météo complet d'une ville
    │   ├── MapScreen.js        # Carte interactive — iOS / Android (WebView)
    │   ├── MapScreen.web.js    # Carte interactive — Web (iframe)
    │   └── SettingsScreen.js   # Paramètres : unité, cache, historique, crédits
    ├── services/
    │   ├── cacheService.js     # Cache AsyncStorage (TTL 30 min, clé lat/lon)
    │   ├── favoritesService.js # CRUD liste de favoris (AsyncStorage)
    │   ├── searchHistoryService.js # Historique des 5 dernières recherches
    │   └── weatherService.js   # Appels Open-Meteo (météo, géocodage, recherche)
    └── utils/
        ├── helpers.js          # Conversions temp., codes WMO, gradients, effets
        ├── mapHtml.js          # Template HTML Leaflet partagé (mobile + web)
        └── webViewNoop.js      # Shim silencieux react-native-webview pour web
```

---

## Sources de données

| Source | Usage | Licence |
|---|---|---|
| [Open-Meteo](https://open-meteo.com/) | Météo actuelle, prévisions horaires 24 h, prévisions 7 jours | CC BY 4.0 |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | Recherche de villes par nom (autocomplétion) | CC BY 4.0 |
| [Nominatim / OpenStreetMap](https://nominatim.openstreetmap.org/) | Géocodage inverse (coordonnées GPS → nom de ville) | ODbL |
| [CartoDB Basemaps](https://carto.com/basemaps/) | Tuiles de carte thème sombre (Dark Matter) | CC BY 3.0 |

---

## Paramètres météo récupérés

| Type | Paramètres |
|---|---|
| Actuel | Température, ressenti, humidité, code WMO, vent (vitesse + direction), pression, précipitations, is_day |
| Horaire (24 h) | Température, probabilité de précipitations, code WMO, is_day |
| Journalier (7 j) | Température min/max, code WMO, indice UV max, lever/coucher du soleil |

---

## Développé avec

- [Expo](https://expo.dev/) — SDK 56
- [React Native](https://reactnative.dev/) — 0.85
- [Leaflet.js](https://leafletjs.com/) — 1.9.4
- [Open-Meteo](https://open-meteo.com/) — API météo gratuite
