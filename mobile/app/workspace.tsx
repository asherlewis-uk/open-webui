import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../src/auth";
import { request } from "../src/api";
import {
  permissionEnabled,
  workspaceAreas,
} from "../src/workspace-management";
import { Header, Notice, Screen, ui } from "../src/ui";
import { theme } from "../src/theme";

export default function WorkspaceScreen() {
  const { origin, credential, user } = useAuth();
  const [permissions, setPermissions] = useState<unknown>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [loadingPermissions, setLoadingPermissions] = useState(false);

  useEffect(() => {
    if (!credential || user?.role === "admin") return;
    let active = true;
    setLoadingPermissions(true);
    request<unknown>(origin, credential, "/users/permissions")
      .then((result) => {
        if (active) {
          setPermissions(result);
          setPermissionError(null);
        }
      })
      .catch((cause) => {
        if (active) {
          setPermissions(null);
          setPermissionError(cause instanceof Error ? cause.message : "Could not load server permissions.");
        }
      })
      .finally(() => {
        if (active) setLoadingPermissions(false);
      });
    return () => {
      active = false;
    };
  }, [credential, origin, user?.role]);

  const visibleAreas = workspaceAreas.filter((area) => {
    if (area.adminOnly) return user?.role === "admin";
    if (area.permission && user?.role !== "admin") {
      return permissionEnabled(permissions, area.permission);
    }
    return true;
  });

  return (
    <Screen>
      <Header title="Workspace" back />
      <ScrollView contentContainerStyle={[ui.content, { paddingBottom: 34 }]}>
        <View style={{ gap: 5 }}>
          <Text style={[ui.title, { fontSize: 26 }]}>Workspace management</Text>
          <Text style={ui.subtitle}>Manage the Open WebUI resources your account can access from this device.</Text>
        </View>
        <Notice>
          The app uses the server’s returned role and effective feature permissions. Every read or change still goes through the server’s own access checks.
        </Notice>
        {permissionError ? (
          <Notice danger>Server permissions could not be loaded. Workspace management stays hidden until access can be checked. {permissionError}</Notice>
        ) : null}
        {loadingPermissions ? <Text style={ui.muted}>Checking workspace access…</Text> : null}
        <WorkspaceLink
          title="Personal notes"
          subtitle="Open your saved notes and pinned references."
          onPress={() => router.push("/notes")}
        />
        {visibleAreas.map((area) => (
          <Pressable
            key={area.id}
            accessibilityRole="button"
            accessibilityLabel={`${area.title}. ${area.endpoint}`}
            onPress={() => router.push({ pathname: "/workspace/[section]", params: { section: area.id } })}
            style={({ pressed }) => [ui.card, { gap: 8, paddingVertical: 17 }, pressed && { opacity: 0.76 }]}
          >
            <View style={[ui.row, { justifyContent: "space-between" }]}>
              <Text style={[ui.text, { fontWeight: "700", flex: 1, fontSize: 15 }]}>{area.title}</Text>
              <Text style={{ color: theme.accent, fontSize: 20 }}>›</Text>
            </View>
            <Text style={ui.muted}>{area.subtitle}</Text>
            <Text style={[ui.muted, { fontSize: 12 }]} selectable>{area.endpoint}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

function WorkspaceLink({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [ui.card, { gap: 8, paddingVertical: 17 }, pressed && { opacity: 0.76 }]}
    >
      <View style={[ui.row, { justifyContent: "space-between" }]}>
        <Text style={[ui.text, { fontWeight: "700", flex: 1, fontSize: 15 }]}>{title}</Text>
        <Text style={{ color: theme.accent, fontSize: 20 }}>›</Text>
      </View>
      <Text style={ui.muted}>{subtitle}</Text>
      <Text style={[ui.muted, { fontSize: 12 }]} selectable>/api/v1/notes/</Text>
    </Pressable>
  );
}
