import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useAuth } from "../src/auth";
import { Header, Notice, Screen, ui } from "../src/ui";
import { theme } from "../src/theme";

const areas = [
  { title: "Personal notes", path: "/notes", endpoint: "/api/v1/notes/", state: "Native list and editor" },
  { title: "Models", endpoint: "/api/v1/models/list", state: "Model selection is available in chat" },
  { title: "Prompts and presets", endpoint: "/api/v1/prompts", state: "Not yet available in the mobile UI" },
  { title: "Knowledge and files", endpoint: "/api/v1/knowledge and /api/v1/files", state: "Chat file upload is available; workspace management is not yet available" },
  { title: "Tools, functions, and skills", endpoint: "/api/v1/tools, /api/v1/functions, /api/v1/skills", state: "Not yet available in the mobile UI" },
  { title: "Channels", endpoint: "/api/v1/channels", state: "Not yet available in the mobile UI" },
  { title: "Calendar and automations", endpoint: "/api/v1/calendars and /api/v1/automations", state: "Not yet available in the mobile UI" },
  { title: "Playground and media", endpoint: "/openai, /api/v1/images, /api/v1/audio", state: "Not yet available in the mobile UI" },
];

export default function WorkspaceScreen() {
  const { user } = useAuth();
  const adminAreas = [
    { title: "Users and groups", endpoint: "/api/v1/users and /api/v1/groups" },
    { title: "Configuration", endpoint: "/api/v1/configs and /api/v1/auths/admin" },
    { title: "Analytics and evaluations", endpoint: "/api/v1/analytics and /api/v1/evaluations" },
  ];
  return (
    <Screen>
      <Header title="Workspace" back />
      <ScrollView contentContainerStyle={[ui.content, { paddingBottom: 34 }]}>
        <View style={{ gap: 5 }}>
          <Text style={[ui.title, { fontSize: 26 }]}>Native feature coverage</Text>
          <Text style={ui.subtitle}>Each listed API stays under the server’s own role, feature, and endpoint checks.</Text>
        </View>
        <Notice>
          This release focuses on secure connection, conversation history, model discovery, streaming chat, and notes. The other areas are shown as gaps instead of simulated.
        </Notice>
        {areas.map((area) => (
          <Pressable
            key={area.title}
            accessibilityRole="button"
            disabled={area.title !== "Personal notes"}
            onPress={() => area.path && router.push("/notes")}
            style={[ui.card, { gap: 8, paddingVertical: 17, opacity: area.title === "Personal notes" ? 1 : 0.78 }]}
          >
            <View style={[ui.row, { justifyContent: "space-between" }]}>
              <Text style={[ui.text, { fontWeight: "700", flex: 1, fontSize: 15 }]}>{area.title}</Text>
              {area.path ? <Ionicons name="chevron-forward" size={17} color={theme.muted} /> : <Text style={[ui.muted, { color: theme.muted }]}>Planned</Text>}
            </View>
            <Text style={ui.muted}>{area.state}</Text>
            <Text style={[ui.muted, { fontSize: 12 }]} selectable>{area.endpoint}</Text>
          </Pressable>
        ))}
        {user?.role === "admin" && (
          <>
            <Text style={[ui.text, { fontWeight: "700", marginTop: 5 }]}>Administrator API families</Text>
            {adminAreas.map((area) => (
              <View key={area.title} style={[ui.card, { gap: 7 }]}>
                <Text style={[ui.text, { fontWeight: "700" }]}>{area.title}</Text>
                <Text style={ui.muted}>Native controls not yet available.</Text>
                <Text style={[ui.muted, { fontSize: 12 }]} selectable>{area.endpoint}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
