import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Wrapper around expo-secure-store that gracefully degrades to AsyncStorage on Web.
 * This avoids runtime errors such as
 *   "_ExpoSecureStore.default.getValueWithKeyAsync is not a function"
 * that occur when SecureStore's native module is not available in the browser.
 */
const isSecureStoreAvailable = Platform.OS !== 'web';

export async function getItem(key: string): Promise<string | null> {
  return isSecureStoreAvailable
    ? SecureStore.getItemAsync(key)
    : AsyncStorage.getItem(key);
}

export async function setItem(key: string, value: string): Promise<void> {
  return isSecureStoreAvailable
    ? SecureStore.setItemAsync(key, value)
    : AsyncStorage.setItem(key, value);
}

export async function deleteItem(key: string): Promise<void> {
  return isSecureStoreAvailable
    ? SecureStore.deleteItemAsync(key)
    : AsyncStorage.removeItem(key);
} 