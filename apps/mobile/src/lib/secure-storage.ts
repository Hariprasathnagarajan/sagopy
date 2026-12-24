import * as SecureStore from "expo-secure-store";
import type { AuthStorageAdapter } from "@sagopy/shared";

/**
 * Encrypted Keychain / Keystore persistence adapter for `useAuthStore` on iOS & Android.
 */
export const secureAuthStorage: AuthStorageAdapter = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};
