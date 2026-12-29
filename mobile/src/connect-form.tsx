import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { DEFAULT_ORIGIN, discoverServer, type CredentialKind, type ServerInfo } from "./api";
import { theme } from "./theme";
import { Field, Notice, PrimaryButton, Screen, ui } from "./ui";

type Mode = "password" | CredentialKind;

export function ConnectFormView({
  connect,
  initialError,
  origin,
}: {
  connect: (origin: string, mode: CredentialKind | "password", identity: string, secret: string) => Promise<void>;
  initialError: string | null;
  origin: string;
}) {
  const [serverOrigin, setServerOrigin] = useState(origin || DEFAULT_ORIGIN);
  const [mode, setMode] = useState<Mode>("password");
  const [identity, setIdentity] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [server, setServer] = useState<ServerInfo | null>(null);

  const connectNow = async () => {
    setBusy(true);
    setError(null);
    try {
      const check = await discoverServer(serverOrigin);
      setServer(check);
      await connect(serverOrigin, mode, identity, secret);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not connect to Open WebUI.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 30, gap: 26 }}
        >
          <View style={{ gap: 14 }}>
            <Image source={require("../assets/favicon-dark.png")} style={{ width: 54, height: 54, borderRadius: 16 }} accessibilityLabel="Open WebUI logo" />
            <View style={{ gap: 7 }}>
              <Text style={[ui.title, { fontSize: 30, letterSpacing: -0.9 }]}>Open WebUI</Text>
              <Text style={[ui.subtitle, { maxWidth: 330 }]}>Your workspace, wherever you are.</Text>
            </View>
            <View style={[ui.row, { gap: 8 }]}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme.accent }} />
              <Text style={[ui.muted, { fontSize: 12 }]}>Native companion for your server</Text>
            </View>
          </View>
          {error && <Notice danger>{error}</Notice>}
          <View style={{ gap: 18, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 22, padding: 18 }}>
            <View style={{ gap: 4 }}>
              <Text style={[ui.text, { fontWeight: "700" }]}>Connect to your server</Text>
              <Text style={ui.muted}>Use the same address you open in your browser.</Text>
            </View>
            <Field
              label="Server address"
              value={serverOrigin}
              onChangeText={setServerOrigin}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              accessibilityLabel="Open WebUI server address"
              placeholder="https://open-webui.example.com"
            />
            <Text style={[ui.muted, { marginTop: -10, fontSize: 12 }]}>A secure HTTPS address is required outside localhost.</Text>
            <View style={{ gap: 9 }}>
              <Text style={[ui.muted, { fontWeight: "600" }]}>Sign-in method</Text>
              <View style={[ui.row, { flexWrap: "wrap", gap: 7 }]}>
                {([
                  ["password", "Password"],
                  ["session", "Session token"],
                  ["apiKey", "API key"],
                ] as [Mode, string][]).map(([value, label]) => (
                  <Pressable
                    key={value}
                    onPress={() => setMode(value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: mode === value }}
                    style={[ui.chip, mode === value && ui.chipActive, { paddingHorizontal: 12 }]}
                  >
                    <Text style={[ui.chipText, mode === value && ui.chipTextActive]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {mode === "password" && (
              <Field
                label="Email"
                value={identity}
                onChangeText={setIdentity}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                accessibilityLabel="Account email"
                placeholder="you@example.com"
              />
            )}
            <Field
              label={mode === "password" ? "Password" : mode === "session" ? "Session token" : "API key"}
              value={secret}
              onChangeText={setSecret}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={mode === "password" ? "Account password" : mode === "session" ? "Session token" : "API key"}
              placeholder={mode === "password" ? "Your password" : "Paste your credential"}
            />
            {server && (
              <Notice>
                Connected to {server.name} v{server.version}. The server will enforce your account permissions and API-key restrictions.
              </Notice>
            )}
            <PrimaryButton title="Connect securely" busy={busy} onPress={() => void connectNow()} />
            <Text style={[ui.muted, { textAlign: "center", fontSize: 12, lineHeight: 18 }]}>
              {Platform.OS === "web"
                ? "Browser preview keeps credentials in this tab’s memory only. Native builds use the device’s secure store."
                : "Credentials stay in the device’s secure store. Passwords are only sent to the server for sign-in."}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
