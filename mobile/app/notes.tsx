import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../src/auth";
import { ApiError, request } from "../src/api";
import { Header, Notice, PrimaryButton, Screen, ui } from "../src/ui";
import { theme } from "../src/theme";

type Note = {
  id: string;
  title: string;
  data?: { content?: { md?: string } };
  access_grants?: Array<Record<string, unknown>>;
  meta?: Record<string, unknown> | null;
  is_pinned?: boolean;
  updated_at?: number;
};

export default function NotesScreen() {
  const { origin, credential, disconnect } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Note | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editorLoading, setEditorLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!credential) return;
    setLoading(true);
    try {
      setNotes(await request<Note[]>(origin, credential, "/notes/"));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load notes.");
      if (cause instanceof Error && cause.message.startsWith("Your session expired")) {
        await disconnect();
      }
    } finally {
      setLoading(false);
    }
  }, [credential, disconnect, origin]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(
    () => notes.filter((note) => `${note.title} ${note.data?.content?.md ?? ""}`.toLowerCase().includes(search.toLowerCase())),
    [notes, search],
  );

  const openNote = async (note?: Note) => {
    setSelected(note ?? null);
    setEditorOpen(true);
    setTitle(note?.title ?? "");
    setContent("");
    setError(null);
    if (!note) return;
    setEditorLoading(true);
    try {
      const fullNote = await request<Note>(origin, credential!, `/notes/${encodeURIComponent(note.id)}`);
      setSelected(fullNote);
      setTitle(fullNote.title);
      setContent(fullNote.data?.content?.md ?? "");
    } catch (cause) {
      setEditorOpen(false);
      setError(cause instanceof Error ? cause.message : "Could not open this note.");
      if (cause instanceof Error && cause.message.startsWith("Your session expired")) {
        await disconnect();
      }
    } finally {
      setEditorLoading(false);
    }
  };

  const save = async () => {
    if (!credential || !title.trim()) {
      setError("Add a title before saving.");
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      title: title.trim(),
      data: { content: { md: content } },
      meta: selected?.meta ?? null,
      access_grants: selected?.access_grants ?? [],
    };
    try {
      if (selected) {
        await request(origin, credential, `/notes/${encodeURIComponent(selected.id)}/update`, {
          method: "POST",
          body: JSON.stringify(body),
        });
      } else {
        await request(origin, credential, "/notes/create", { method: "POST", body: JSON.stringify(body) });
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSelected(null);
      setEditorOpen(false);
      await refresh();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : "Could not save this note.");
    } finally {
      setSaving(false);
    }
  };

  const pin = async (note: Note) => {
    if (!credential) return;
    try {
      await request(origin, credential, `/notes/${encodeURIComponent(note.id)}/pin`, { method: "POST" });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the pin.");
    }
  };

  return (
    <Screen>
      <Header title="Notes" back action={
        <Pressable accessibilityRole="button" accessibilityLabel="Create a note" onPress={() => openNote()} style={[ui.iconButton, { backgroundColor: theme.accent }]}>
          <Ionicons name="add" size={23} color={theme.accentText} />
        </Pressable>
      } />
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 13 }}>
          <Text style={[ui.title, { fontSize: 25, marginBottom: 13 }]}>Your notes</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search notes"
            placeholderTextColor={theme.muted}
            accessibilityLabel="Search notes"
            style={{ minHeight: 52, borderRadius: 16, borderColor: theme.border, borderWidth: 1, backgroundColor: theme.surface, paddingHorizontal: 15, color: theme.text, fontFamily: "Inter", fontSize: 15 }}
          />
        </View>
        {error && <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}><Notice danger>{error}</Notice></View>}
        {loading ? (
          <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={theme.accent} /></View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(note) => note.id}
             contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 28, gap: 11, flexGrow: 1 }}
            onRefresh={() => void refresh()}
            refreshing={loading}
            renderItem={({ item }) => (
              <View style={[ui.card, { gap: 10, paddingVertical: 17 }]}>
                <Pressable accessibilityRole="button" onPress={() => openNote(item)} style={({ pressed }) => [pressed && { opacity: 0.72 }]}>
                  <Text style={[ui.text, { fontWeight: "700", fontSize: 16 }]} numberOfLines={1}>{item.title}</Text>
                  <Text style={[ui.muted, { marginTop: 7, lineHeight: 20 }]} numberOfLines={3}>{item.data?.content?.md || "Empty note"}</Text>
                </Pressable>
                <View style={[ui.row, { justifyContent: "space-between" }]}>
                  <Text style={ui.muted}>{item.is_pinned ? "Pinned" : "Note"}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={item.is_pinned ? "Unpin note" : "Pin note"} onPress={() => void pin(item)} style={ui.iconButton}>
                    <Ionicons name={item.is_pinned ? "pin" : "pin-outline"} size={17} color={item.is_pinned ? theme.accent : theme.muted} />
                  </Pressable>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={{ flex: 1, minHeight: 230, alignItems: "center", justifyContent: "center", gap: 9 }}>
                <Text style={[ui.text, { fontWeight: "700" }]}>No notes found</Text>
                <Text style={ui.muted}>Create a note or adjust your search.</Text>
              </View>
            }
          />
        )}
      </View>
      <Modal visible={editorOpen} animationType="slide" onRequestClose={() => setEditorOpen(false)}>
        <Screen>
          <Header title={selected ? "Edit note" : "New note"} back action={
            <Pressable accessibilityRole="button" onPress={() => setEditorOpen(false)} style={ui.iconButton}>
              <Ionicons name="close" size={20} color={theme.text} />
            </Pressable>
          } />
          {editorLoading ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={theme.accent} /></View>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.content, { flexGrow: 1 }]}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Note title"
                placeholderTextColor={theme.muted}
                accessibilityLabel="Note title"
                style={{ color: theme.text, fontSize: 21, fontWeight: "700", padding: 4, fontFamily: "Inter" }}
              />
              <TextInput
                value={content}
                onChangeText={setContent}
                multiline
                textAlignVertical="top"
                placeholder="Write your note…"
                placeholderTextColor={theme.muted}
                accessibilityLabel="Note content"
                style={{ minHeight: 260, color: theme.text, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: 16, padding: 15, fontSize: 15, lineHeight: 23, fontFamily: "Inter" }}
              />
              {error && <Notice danger>{error}</Notice>}
              <PrimaryButton title="Save note" busy={saving} disabled={editorLoading} onPress={() => void save()} />
            </ScrollView>
          )}
        </Screen>
      </Modal>
    </Screen>
  );
}
