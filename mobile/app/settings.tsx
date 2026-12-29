import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../src/auth";
import { discoverServer } from "../src/api";
import { Header, Notice, PrimaryButton, Screen, ui } from "../src/ui";
import { theme } from "../src/theme";

export default function SettingsScreen() {
  const { origin, credentialKind, server, user, disconnect } = useAuth();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const permissions = user?.permissions ? Object.keys(user.permissions).filter((key) => Boolean(user.permissions?.[key])) : [];

  const verify = async () => {
    setChecking(true);
    setMessage(null);
    try {
      const info = await discoverServer(origin);
      setMessage(`${info.name} v${info.version} is reachable over HTTPS.`);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "The server check failed.");
    } finally {
      setChecking(false);
    }
  };

  const signOut = () => {
    Alert.alert("Sign out?", "This removes the saved credential from this device.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await disconnect();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <Screen>
      <Header title="Settings" back />
      <ScrollView contentContainerStyle={[ui.content, { paddingBottom: 38 }]}>
        <View style={{ gap: 4 }}>
          <Text style={[ui.title, { fontSize: 26 }]}>Account and connection</Text>
          <Text style={ui.subtitle}>The server remains the source of truth for your account and access.</Text>
        </View>
        <View style={[ui.card, { gap: 15, paddingVertical: 18 }]}>
          <Detail label="Account" value={user?.name || user?.email || "Connected"} />
          <Detail label="Role" value={user?.role || "Member"} />
          <Detail label="Credential" value={credentialKind === "apiKey" ? "API key" : "Session token"} />
          <Detail label="Server" value={origin} />
          <Detail label="Open WebUI version" value={server?.version || "Unknown"} />
          <View style={ui.divider} />
          <PrimaryButton title="Check server connection" busy={checking} onPress={() => void verify()} />
          {message && <Notice>{message}</Notice>}
        </View>
        <View style={[ui.card, { gap: 11, paddingVertical: 18 }]}>
          <View style={[ui.row, { alignItems: "flex-start" }]}>
            <Ionicons name="shield-checkmark-outline" size={19} color={theme.accent} />
            <Text style={[ui.text, { fontWeight: "700", flex: 1 }]}>Access granted by the server</Text>
          </View>
          <Text style={ui.muted}>
            The app does not elevate privileges or bypass API-key endpoint restrictions. A denied request stays denied here.
          </Text>
          {permissions.length ? (
            <Text style={ui.muted}>Permission keys: {permissions.join(", ")}</Text>
          ) : (
            <Text style={ui.muted}>No permission map was returned by the current session.</Text>
          )}
        </View>
        {credentialKind === "apiKey" && (
          <Notice>
            Signing out removes the API key from this device only. Revoke the key in Open WebUI if you need to disable it.
          </Notice>
        )}
        <Pressable onPress={signOut} accessibilityRole="button" style={({ pressed }) => [ui.card, ui.row, { borderColor: "#593333", minHeight: 58 }, pressed && { opacity: 0.72 }]}>
          <Ionicons name="log-out-outline" size={19} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: "700" }}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={[ui.row, { alignItems: "flex-start" }]}>
      <Text style={[ui.muted, { width: 88 }]}>{label}</Text>
      <Text style={[ui.text, { flex: 1, fontSize: 14 }]} selectable>{value}</Text>
    </View>
  );
}
