import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "./theme";

export function Screen({ children }: React.PropsWithChildren) {
  return <SafeAreaView style={styles.screen}>{children}</SafeAreaView>;
}

export function Header({
  title,
  back = false,
  action,
}: {
  title: string;
  back?: boolean;
  action?: React.ReactNode;
}) {
  return (
      <View style={styles.header}>
      {back ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} hitSlop={8} style={styles.headerIcon}>
          <Ionicons name="arrow-back" size={21} color={theme.text} />
        </Pressable>
      ) : (
        <Image source={require("../assets/favicon-dark.png")} style={styles.headerLogo} accessibilityLabel="Open WebUI" />
      )}
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      {action ?? <View style={styles.headerIcon} />}
    </View>
  );
}

export function PrimaryButton({
  title,
  busy,
  disabled,
  ...props
}: PressableProps & { title: string; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      style={({ pressed }) => [styles.primaryButton, (disabled || busy) && styles.disabled, pressed && styles.pressed]}
      {...props}
    >
      {busy ? <ActivityIndicator color={theme.accentText} /> : <Text style={styles.primaryButtonText}>{title}</Text>}
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function Notice({ children, danger = false }: React.PropsWithChildren<{ danger?: boolean }>) {
  return <Text accessibilityRole="alert" style={[styles.notice, danger && styles.noticeDanger]}>{children}</Text>;
}

export const ui = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 28, gap: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  muted: { color: theme.muted, fontSize: 13, lineHeight: 19, fontFamily: "Inter" },
  text: { color: theme.text, fontSize: 15, lineHeight: 23, fontFamily: "Inter" },
  title: { color: theme.text, fontSize: 25, fontWeight: "700", letterSpacing: -0.5, fontFamily: "Inter" },
  subtitle: { color: theme.muted, fontSize: 14, lineHeight: 21, fontFamily: "Inter" },
  card: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: theme.radius,
    padding: 16,
  },
  chip: {
    borderRadius: 99,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: "#19345a", borderColor: "#315c93" },
  chipText: { color: theme.text, fontSize: 13, fontWeight: "600", fontFamily: "Inter" },
  chipTextActive: { color: "#b9d4ff" },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.surfaceRaised,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: theme.border },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  header: {
    minHeight: 62,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#292929",
  },
  headerIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: theme.surfaceRaised },
  headerLogo: {
    width: 36,
    height: 36,
    borderRadius: 12,
    resizeMode: "cover",
  },
  headerTitle: { flex: 1, color: theme.text, fontSize: 17, fontWeight: "600", fontFamily: "Inter", letterSpacing: -0.2 },
  primaryButton: {
    minHeight: 54,
    backgroundColor: theme.accent,
    borderRadius: 16,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: { color: theme.accentText, fontWeight: "700", fontSize: 15, fontFamily: "Inter" },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  field: { gap: 8 },
  label: { color: theme.muted, fontWeight: "600", fontSize: 13 },
  input: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.text,
    backgroundColor: theme.surface,
    fontSize: 15,
    fontFamily: "Inter",
  },
  notice: {
    color: theme.text,
    backgroundColor: theme.surfaceRaised,
    borderRadius: 12,
    padding: 14,
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter",
  },
  noticeDanger: { color: theme.danger, backgroundColor: "#382524" },
});
