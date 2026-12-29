import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const browserSession = new Map<string, string>();

export const secureStorage = {
  async get(key: string) {
    if (Platform.OS === "web") return browserSession.get(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === "web") {
      browserSession.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string) {
    if (Platform.OS === "web") {
      browserSession.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};
