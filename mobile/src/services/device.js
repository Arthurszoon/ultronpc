import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';

const CART_KEY = '@ultronpc_cart';
const FAVORITES_KEY = '@ultronpc_favorites';
const COUPON_KEY = '@ultronpc_unlocked_coupon';

// Configure foreground local notification display safely
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Ignore on unsupported web environments
}

// ------------------------------------------------------------------
// 1. Local Storage (AsyncStorage)
// ------------------------------------------------------------------
export async function loadCartStorage() {
  try {
    const raw = await AsyncStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveCartStorage(cart) {
  try {
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage write error
  }
}

export async function loadFavoritesStorage() {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveFavoritesStorage(favs) {
  try {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  } catch {
    // Ignore
  }
}

export async function loadCouponStorage() {
  try {
    return (await AsyncStorage.getItem(COUPON_KEY)) || '';
  } catch {
    return '';
  }
}

export async function saveCouponStorage(code) {
  try {
    if (code) {
      await AsyncStorage.setItem(COUPON_KEY, code);
    } else {
      await AsyncStorage.removeItem(COUPON_KEY);
    }
  } catch {
    // Ignore
  }
}

// ------------------------------------------------------------------
// 2. Camera & Media Library (expo-image-picker)
// ------------------------------------------------------------------
export async function pickProductImage(mode = 'camera') {
  const options = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [16, 9],
    quality: 0.45,
    base64: true,
  };

  if (mode === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Permissão de câmera negada. Autorize nas configurações do aparelho.');
    }
    const result = await ImagePicker.launchCameraAsync(options);
    if (result.canceled || !result.assets?.length) return null;
    const asset = result.assets[0];
    return asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permissão da galeria negada.');
  }
  const result = await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  return asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
}

// ------------------------------------------------------------------
// 3. Geolocation & Freight Calculation (expo-location)
// ------------------------------------------------------------------
function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function getLocationAndCalculateFreight() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Permissão de localização (GPS) negada.');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;
  // UltronPC Distribution Center (São Paulo - SP)
  const hqLat = -23.5505;
  const hqLon = -46.6333;
  const distanceKm = haversineKm(hqLat, hqLon, latitude, longitude);
  const freightBrl = Number(Math.min(149.9, Math.max(19.9, 19.9 + distanceKm * 0.045)).toFixed(2));

  let city = '';
  let state = '';
  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (places && places.length > 0) {
      city = places[0].city || places[0].subregion || '';
      state = places[0].region || '';
    }
  } catch {
    // Reverse geocoding can fail offline; coordinates still succeed
  }

  return {
    latitude: Number(latitude.toFixed(5)),
    longitude: Number(longitude.toFixed(5)),
    distanceKm: Math.round(distanceKm),
    freightBrl,
    city,
    state,
  };
}

// ------------------------------------------------------------------
// 4. Local Notifications (expo-notifications)
// ------------------------------------------------------------------
export async function initNotificationsChannel() {
  if (Platform.OS === 'web') return false;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('ultronpc-orders', {
        name: 'Pedidos UltronPC',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 150, 200],
        lightColor: '#00E5FF',
      });
    }
    return finalStatus === 'granted';
  } catch {
    return false;
  }
}

export async function sendLocalNotification(title, body) {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    const granted = await initNotificationsChannel();
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null, // Immediate local notification
    });
    return true;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------
// 5. Motion Sensor / Accelerometer + Haptics (expo-sensors & expo-haptics)
// ------------------------------------------------------------------
export function subscribeShakeDetector(onShake) {
  if (Platform.OS === 'web') {
    return () => {};
  }

  let lastTrigger = 0;
  try {
    Accelerometer.setUpdateInterval(180);
    const subscription = Accelerometer.addListener(({ x, y, z }) => {
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();
      if (magnitude > 2.15 && now - lastTrigger > 1800) {
        lastTrigger = now;
        onShake();
      }
    });
    return () => subscription && subscription.remove();
  } catch {
    return () => {};
  }
}

export async function triggerHaptic(kind = 'light') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch {
    // Ignore on devices without haptics
  }
}
