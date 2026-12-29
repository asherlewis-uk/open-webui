import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  Share,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../src/auth";
import {
  archiveChat,
  cloneChat,
  deleteChat,
  listChats,
  listModels,
  pinChat,
  shareChat,
  type ChatSummary,
  type Model,
} from "../src/api";
import { Header, Notice, Screen, ui } from "../src/ui";
import { theme } from "../src/theme";
import { ConnectFormView } from "../src/connect-form";

type Filter = "all" | "pinned" | "archived" | "shared";

export default function HomeScreen() {
  const { origin, credential, user, server, error, setError, disconnect } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<ChatSummary | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!credential) return;
    setLoading(true);
    try {
      setChats(await listChats(origin, credential, filter, search));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load conversations.");
      setChats([]);
      if (cause instanceof Error && cause.message.startsWith("Your session expired")) {
        await disconnect();
      }
    } finally {
      setLoading(false);
    }
  }, [credential, disconnect, filter, origin, search, setError]);

  useEffect(() => {
    if (!credential) return;
    let active = true;
    setModelLoading(true);
    listModels(origin, credential)
      .then((items) => {
        if (!active) return;
        setModels(items);
        setSelectedModel((current) => current || items[0]?.id || "");
      })
      .catch(async (cause) => {
        setError(cause instanceof Error ? cause.message : "Unable to discover models.");
        if (cause instanceof Error && cause.message.startsWith("Your session expired")) {
          await disconnect();
        }
      })
      .finally(() => active && setModelLoading(false));
    return () => {
      active = false;
    };
  }, [credential, disconnect, origin, setError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedModelName = useMemo(
    () => models.find((model) => model.id === selectedModel)?.name ?? selectedModel,
    [models, selectedModel],
  );

  const newConversation = async () => {
    if (!selectedModel) {
      setError("No model is available to start a conversation.");
      return;
    }
    await Haptics.selectionAsync();
    router.push({ pathname: "/chat/[id]", params: { id: "new", model: selectedModel } });
  };

  const runChatAction = async (action: "archive" | "pin" | "clone" | "share" | "delete") => {
    if (!selectedChat || !credential) return;
    const selected = selectedChat;
    setActionBusy(true);
    try {
      if (action === "delete") {
        Alert.alert("Delete conversation?", "This permanently deletes this conversation from the server.", [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              try {
                await deleteChat(origin, credential, selected.id);
                setSelectedChat(null);
                await refresh();
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "Could not delete this conversation.");
              }
            },
          },
        ]);
      } else if (action === "archive") {
        await archiveChat(origin, credential, selected.id);
        setSelectedChat(null);
        await refresh();
      } else if (action === "pin") {
        await pinChat(origin, credential, selected.id);
        setSelectedChat(null);
        await refresh();
      } else if (action === "clone") {
        const cloned = await cloneChat(origin, credential, selected.id);
        setSelectedChat(null);
        await refresh();
        router.push({ pathname: "/chat/[id]", params: { id: cloned.id } });
      } else {
        const shared = await shareChat(origin, credential, selected.id);
        if (!shared.share_id) throw new Error("The server did not return a share link.");
        const link = `${origin}/share/${shared.share_id}`;
        await Share.share({ message: link, url: link });
        setSelectedChat(null);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This conversation action failed.");
    } finally {
      setActionBusy(false);
    }
  };

  if (!credential) {
    return <ConnectScreen />;
  }

  return (
    <Screen>
      <Header
        title={server?.name ?? "Open WebUI"}
        action={
          <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push("/settings")} style={ui.iconButton}>
            <Ionicons name="settings-outline" size={19} color={theme.text} />
          </Pressable>
        }
      />
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 23, paddingBottom: 14, gap: 15 }}>
          <View style={[ui.row, { justifyContent: "space-between" }]}>
            <View style={{ flex: 1 }}>
              <Text style={[ui.title, { fontSize: 26 }]}>Your conversations</Text>
              <Text style={[ui.subtitle, { marginTop: 4, fontSize: 12 }]} numberOfLines={1}>
                {user?.name || user?.email || "Connected"} · {server?.version ?? "server"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start a new conversation"
              onPress={() => void newConversation()}
              style={({ pressed }) => [ui.iconButton, { backgroundColor: theme.accent }, pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] }]}
            >
              <Ionicons name="add" size={25} color={theme.accentText} />
            </Pressable>
          </View>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations"
            placeholderTextColor={theme.muted}
            accessibilityLabel="Search conversations"
            returnKeyType="search"
            style={{
              minHeight: 52,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: theme.border,
              backgroundColor: theme.surface,
              paddingHorizontal: 14,
              color: theme.text,
              fontSize: 14,
              fontFamily: "Inter",
            }}
          />
          <Pressable
            onPress={() => setModelPickerOpen((current) => !current)}
            accessibilityRole="button"
            accessibilityLabel={`Selected model: ${selectedModelName || "none"}`}
            style={({ pressed }) => [ui.card, ui.row, { paddingVertical: 13, minHeight: 54 }, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="sparkles-outline" size={17} color={theme.accent} />
            <Text style={[ui.text, { flex: 1, fontSize: 14 }]} numberOfLines={1}>
              {selectedModelName || (modelLoading ? "Loading models…" : "No model selected")}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.muted} />
          </Pressable>
          {modelPickerOpen && (
            <View style={[ui.card, { padding: 8, maxHeight: 160 }]}>
              <FlatList
                data={models}
                keyExtractor={(model) => model.id}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      setSelectedModel(item.id);
                      setModelPickerOpen(false);
                    }}
                    style={{ padding: 11 }}
                  >
                    <Text style={[ui.text, { fontSize: 14 }]}>{item.name || item.id}</Text>
                    {item.name && <Text style={ui.muted}>{item.id}</Text>}
                  </Pressable>
                )}
              />
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {(["all", "pinned", "archived", "shared"] as Filter[]).map((item) => (
              <Pressable
                key={item}
                onPress={() => setFilter(item)}
                style={[ui.chip, filter === item && ui.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === item }}
              >
                <Text style={[ui.chipText, filter === item && ui.chipTextActive]}>
                  {item[0].toUpperCase() + item.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        {error && <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}><Notice danger>{error}</Notice></View>}
        <View style={{ flex: 1 }}>
          {loading && chats.length === 0 ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <ActivityIndicator color={theme.accent} />
            </View>
          ) : (
            <FlatList
              data={chats}
              keyExtractor={(chat) => chat.id}
              contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 20, gap: 9, flexGrow: 1 }}
              refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void refresh()} tintColor={theme.accent} />}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open conversation ${item.title || "Untitled chat"}`}
                  onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id } })}
                  onLongPress={() => setSelectedChat(item)}
                  style={({ pressed }) => [ui.card, { paddingVertical: 15, borderRadius: 17 }, pressed && { opacity: 0.74, transform: [{ scale: 0.995 }] }]}
                >
                  <View style={[ui.row, { justifyContent: "space-between" }]}>
                    <Text style={[ui.text, { fontWeight: "600", flex: 1, fontSize: 15, lineHeight: 21 }]} numberOfLines={2}>
                      {item.title || "New conversation"}
                    </Text>
                    {item.pinned && <Ionicons name="pin" size={15} color={theme.accent} />}
                  </View>
                  <Text style={[ui.muted, { marginTop: 6, fontSize: 12 }]} numberOfLines={1}>
                    {item.folder_id ? "In a folder" : "Conversation"}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={{ padding: 28, alignItems: "center", justifyContent: "center", flex: 1, gap: 8 }}>
                  <Ionicons name="chatbubble-ellipses-outline" size={27} color={theme.muted} />
                  <Text style={[ui.text, { fontWeight: "700" }]}>No conversations here</Text>
                  <Text style={ui.muted}>Start a conversation or change the filter.</Text>
                  <Pressable onPress={() => void newConversation()} style={{ padding: 10 }}>
                    <Text style={{ color: theme.accent, fontWeight: "700" }}>Start a chat</Text>
                  </Pressable>
                </View>
              }
            />
          )}
        </View>
        <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
          <Pressable
            onPress={() => router.push("/workspace")}
            accessibilityRole="button"
            style={[ui.row, { justifyContent: "center", paddingVertical: 10 }]}
          >
            <Ionicons name="grid-outline" size={16} color={theme.muted} />
            <Text style={ui.muted}>Workspace and server coverage</Text>
          </Pressable>
        </View>
      </View>
      <Modal visible={!!selectedChat} transparent animationType="slide" onRequestClose={() => setSelectedChat(null)}>
        <Pressable onPress={() => setSelectedChat(null)} style={{ flex: 1, backgroundColor: "#0009", justifyContent: "flex-end" }}>
          <Pressable onPress={(event) => event.stopPropagation()} style={{ backgroundColor: theme.surface, padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 9 }}>
            <Text style={[ui.text, { fontWeight: "700", marginBottom: 5 }]} numberOfLines={2}>{selectedChat?.title || "Conversation actions"}</Text>
            <ActionRow label={selectedChat?.pinned ? "Unpin conversation" : "Pin conversation"} icon="pin-outline" busy={actionBusy} onPress={() => void runChatAction("pin")} />
            <ActionRow label={selectedChat?.archived ? "Unarchive conversation" : "Archive conversation"} icon="archive-outline" busy={actionBusy} onPress={() => void runChatAction("archive")} />
            <ActionRow label="Create a copy" icon="copy-outline" busy={actionBusy} onPress={() => void runChatAction("clone")} />
            <ActionRow label="Share conversation" icon="share-outline" busy={actionBusy} onPress={() => void runChatAction("share")} />
            <ActionRow label="Delete conversation" icon="trash-outline" danger busy={actionBusy} onPress={() => void runChatAction("delete")} />
            <Pressable onPress={() => setSelectedChat(null)} style={{ alignItems: "center", padding: 12 }}>
              <Text style={ui.muted}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function ActionRow({
  label,
  icon,
  danger = false,
  busy = false,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  danger?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable disabled={busy} onPress={onPress} accessibilityRole="button" style={[ui.row, { paddingVertical: 12, opacity: busy ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={19} color={danger ? theme.danger : theme.text} />
      <Text style={[ui.text, { color: danger ? theme.danger : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

function ConnectScreen() {
  const { error, ready } = useAuth();
  if (!ready) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
          <ActivityIndicator color={theme.accent} />
          <Text style={ui.muted}>Checking your saved connection…</Text>
        </View>
      </Screen>
    );
  }
  return <ConnectForm initialError={error} />;
}

function ConnectForm({ initialError }: { initialError: string | null }) {
  const auth = useAuth();
  return <ConnectFormView connect={auth.connect} initialError={initialError} origin={auth.origin} />;
}
