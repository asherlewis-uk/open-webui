import { Ionicons } from "@expo/vector-icons";
import * as Crypto from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import Markdown from "react-native-markdown-display";
import { useAuth } from "../../src/auth";
import {
  ApiError,
  createChat,
  getChat,
  listModels,
  saveChat,
  streamCompletion,
  uploadFile,
  type ChatMessage,
  type ChatRecord,
  type Model,
} from "../../src/api";
import { Header, Notice, Screen, ui } from "../../src/ui";
import { theme } from "../../src/theme";

type Attachment = { uri: string; name: string; mimeType?: string; uploaded?: Record<string, unknown> };

export default function ChatScreen() {
  const params = useLocalSearchParams<{ id: string; model?: string }>();
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const initialModel = Array.isArray(params.model) ? params.model[0] : params.model;
  const { origin, credential, setError, disconnect } = useAuth();
  const [chat, setChat] = useState<ChatRecord | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [modelId, setModelId] = useState<string>(initialModel ?? "");
  const [pickerVisible, setPickerVisible] = useState(false);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(routeId !== "new");
  const [sending, setSending] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const [error, setLocalError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const modelLabel = models.find((model) => model.id === modelId)?.name ?? modelId;
  const messages = useMemo(() => {
    const history = chat?.chat?.history;
    const map = history?.messages ?? {};
    const result: ChatMessage[] = [];
    let current = history?.currentId ?? null;
    const visited = new Set<string>();
    while (current && map[current] && !visited.has(current)) {
      visited.add(current);
      result.push(map[current]);
      current = map[current].parentId ?? null;
    }
    return result.reverse();
  }, [chat]);

  const load = useCallback(async () => {
    if (!credential) return;
    try {
      const availableModels = await listModels(origin, credential);
      setModels(availableModels);
      if (routeId === "new") {
        setModelId((current) => current || availableModels[0]?.id || "");
      } else {
        const existing = await getChat(origin, credential, routeId);
        setChat(existing);
        setModelId((current) => current || existing.chat.models?.[0] || availableModels[0]?.id || "");
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unable to open this conversation.";
      setLocalError(message);
      setError(message);
      if (cause instanceof ApiError && cause.status === 401) {
        await disconnect();
      }
      if (cause instanceof ApiError && cause.status === 401) {
        await disconnect();
      }
    } finally {
      setLoading(false);
    }
  }, [credential, origin, routeId, setError]);

  useEffect(() => {
    void load();
    return () => abortRef.current?.abort();
  }, [load]);

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
      if (result.canceled || !result.assets?.[0]) return;
      const file = result.assets[0];
      setAttachments((current) => [...current, { uri: file.uri, name: file.name, mimeType: file.mimeType }]);
    } catch (cause) {
      setLocalError(cause instanceof Error ? cause.message : "Could not open the document picker.");
    }
  };

  const persistDraftMessage = async (
    activeChat: ChatRecord,
    userMessage: ChatMessage,
    assistantMessage: ChatMessage,
    nextMessages: Record<string, ChatMessage>,
  ) => {
    const nextChat = await saveChat(origin, credential!, activeChat.id, {
      ...activeChat.chat,
      models: [modelId],
      history: { messages: nextMessages, currentId: assistantMessage.id },
    });
    setChat(nextChat);
    return nextChat;
  };

  const requestAnswer = async (
    activeChat: ChatRecord,
    userMessage: ChatMessage,
    assistantMessage: ChatMessage,
    context: ChatMessage[],
    files: Array<Record<string, unknown>>,
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setStreamActive(true);
    const currentHistory = activeChat.chat.history?.messages ?? {};
    const children = currentHistory[userMessage.parentId ?? ""]?.childrenIds;
    const newMessages = { ...currentHistory, [userMessage.id]: userMessage, [assistantMessage.id]: assistantMessage };
    if (children) {
      newMessages[userMessage.parentId!] = {
        ...currentHistory[userMessage.parentId!],
        childrenIds: [...new Set([...children, userMessage.id])],
      };
    }
    if (userMessage.childrenIds?.length) {
      newMessages[userMessage.id] = { ...newMessages[userMessage.id], childrenIds: userMessage.childrenIds };
    }
    await persistDraftMessage(activeChat, userMessage, assistantMessage, newMessages);
    setSending(true);
    setLocalError(null);
    setChat((current) =>
      current
        ? {
            ...current,
            chat: { ...current.chat, history: { messages: newMessages, currentId: assistantMessage.id } },
          }
        : current,
    );

    const payload = {
      model: modelId,
      messages: context.map((message) => ({ role: message.role, content: message.content })),
      stream: true,
      chat_id: activeChat.id,
      id: assistantMessage.id,
      parent_id: userMessage.parentId ?? null,
      user_message: {
        id: userMessage.id,
        role: "user",
        content: userMessage.content,
        parentId: userMessage.parentId ?? null,
        childrenIds: [assistantMessage.id],
        timestamp: userMessage.timestamp,
        files,
      },
      files,
    };
    try {
      const finalText = await streamCompletion(origin, credential!, payload, controller.signal, (content) => {
        setChat((current) => {
          if (!current) return current;
          const currentMessages = current.chat.history?.messages ?? {};
          return {
            ...current,
            chat: {
              ...current.chat,
              history: {
                messages: {
                  ...currentMessages,
                  [assistantMessage.id]: { ...currentMessages[assistantMessage.id], content },
                },
                currentId: assistantMessage.id,
              },
            },
          };
        });
      });
      if (controller.signal.aborted) return;
      const updated = await getChat(origin, credential!, activeChat.id);
      setChat(updated);
      if (!finalText) setLocalError("The model returned an empty response.");
    } catch (cause) {
      if (controller.signal.aborted) return;
      const message =
        cause instanceof ApiError && cause.status === 401
          ? "Your session expired or the credential was rejected. Sign in again."
          : cause instanceof Error
            ? cause.message
            : "The model response failed.";
      setLocalError(message);
      setError(message);
      try {
        setChat(await getChat(origin, credential!, activeChat.id));
      } catch {
        // Keep the optimistic message visible with its error state.
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreamActive(false);
      setSending(false);
      await Haptics.selectionAsync();
    }
  };

  const send = async () => {
    const text = draft.trim();
    if ((!text && attachments.length === 0) || sending || !credential) return;
    if (!modelId) {
      setLocalError("Choose an available model before sending.");
      return;
    }
    setDraft("");
    setLocalError(null);
    setSending(true);
    let activeChat = chat;
    try {
      if (!activeChat) {
        activeChat = await createChat(origin, credential, modelId);
        setChat(activeChat);
      }
      const uploaded = await Promise.all(
        attachments.map((file) => uploadFile(origin, credential, file)),
      );
      const apiFiles = uploaded.map((file) => ({
        type: "file",
        file,
        id: file.id,
        url: String(file.id ?? ""),
        name: file.filename ?? file.name,
        collection_name:
          file.meta && typeof file.meta === "object"
            ? ((file.meta as Record<string, unknown>).collection_name ?? "")
            : "",
        status: "uploaded",
        error: "",
        itemId: Crypto.randomUUID(),
        size: file.meta && typeof file.meta === "object" ? (file.meta as Record<string, unknown>).size : undefined,
      }));
      const history = activeChat.chat.history ?? { messages: {}, currentId: null };
      const parentId = history.currentId ?? null;
      const userId = Crypto.randomUUID();
      const assistantId = Crypto.randomUUID();
      const userMessage: ChatMessage = {
        id: userId,
        role: "user",
        content: text || "Please review the attached file.",
        timestamp: Date.now(),
        parentId,
        childrenIds: [assistantId],
        files: apiFiles,
      };
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        parentId: userId,
        childrenIds: [],
        model: modelId,
        done: false,
      };
      const currentMap = history.messages ?? {};
      const context = [
        ...messages,
        { ...userMessage, content: userMessage.content },
      ];
      await requestAnswer(activeChat, userMessage, assistantMessage, context, apiFiles);
      setAttachments([]);
    } catch (cause) {
      setLocalError(cause instanceof Error ? cause.message : "Could not send this message.");
      setDraft(text);
      setSending(false);
    }
  };

  const stop = () => abortRef.current?.abort();

  const retry = async () => {
    if (!chat || sending || !messages.length) return;
    const latestUser = [...messages].reverse().find((message) => message.role === "user");
    if (!latestUser) return;
    const retryAssistant: ChatMessage = {
      id: Crypto.randomUUID(),
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      parentId: latestUser.id,
      childrenIds: [],
      model: modelId,
      done: false,
    };
    const currentMap = chat.chat.history?.messages ?? {};
    const updatedUser = {
      ...latestUser,
      childrenIds: [...(latestUser.childrenIds ?? []), retryAssistant.id],
    };
    const branchChat = {
      ...chat,
      chat: {
        ...chat.chat,
        history: { messages: { ...currentMap, [latestUser.id]: updatedUser }, currentId: latestUser.id },
      },
    };
    const branchContext = messages.slice(0, messages.indexOf(latestUser) + 1);
    await requestAnswer(branchChat, updatedUser, retryAssistant, branchContext, latestUser.files ?? []);
  };

  if (!credential) return null;

  return (
    <Screen>
      <Header
        title={chat?.title || (routeId === "new" ? "New conversation" : "Conversation")}
        back
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose a model"
            onPress={() => setPickerVisible(true)}
            style={[ui.iconButton, { width: 44 }]}
          >
            <Ionicons name="sparkles-outline" size={18} color={theme.accent} />
          </Pressable>
        }
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}>
        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={theme.accent} />
          </View>
        ) : (
          <>
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(message) => message.id}
              contentContainerStyle={{ paddingHorizontal: 17, paddingTop: 17, paddingBottom: 18, gap: 14, flexGrow: 1 }}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
              ListHeaderComponent={
                messages.length === 0 ? (
                  <View style={{ flex: 1, minHeight: 280, alignItems: "center", justifyContent: "center", gap: 12 }}>
                    <View style={{ backgroundColor: theme.surfaceRaised, width: 58, height: 58, borderRadius: 20, justifyContent: "center", alignItems: "center" }}>
                      <Ionicons name="sparkles" size={25} color={theme.accent} />
                    </View>
                    <Text style={ui.title}>What’s on your mind?</Text>
                    <Text style={[ui.subtitle, { textAlign: "center" }]}>Start a real conversation with {modelLabel || "your model"}.</Text>
                  </View>
                ) : undefined
              }
              renderItem={({ item, index }) => (
                <View style={{ gap: 5 }}>
                  <MessageBubble message={item} />
                  {item.role === "assistant" && index === messages.length - 1 && !sending && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Regenerate response"
                      onPress={() => void retry()}
                      style={[ui.row, { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 5 }]}
                    >
                      <Ionicons name="refresh-outline" size={16} color={theme.muted} />
                      <Text style={ui.muted}>Regenerate</Text>
                    </Pressable>
                  )}
                </View>
              )}
              ListFooterComponent={
                error ? (
                  <Notice danger>{error}</Notice>
                ) : undefined
              }
            />
            {attachments.length > 0 && (
              <View style={[ui.row, { paddingHorizontal: 16, paddingBottom: 8, flexWrap: "wrap" }]}>
                {attachments.map((file, index) => (
                  <Pressable
                    key={`${file.uri}-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${file.name}`}
                    onPress={() => setAttachments((current) => current.filter((_, i) => i !== index))}
                    style={[ui.chip, { backgroundColor: theme.surfaceRaised }]}
                  >
                    <Text style={ui.chipText} numberOfLines={1}>{file.name} ×</Text>
                  </Pressable>
                ))}
              </View>
            )}
            <View style={[ui.card, { marginHorizontal: 12, marginBottom: 8, padding: 9, borderRadius: 22, backgroundColor: "#1c1c1c" }]}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                multiline
                maxLength={20000}
                placeholder="Message Open WebUI"
                placeholderTextColor={theme.muted}
                accessibilityLabel="Write a message"
                style={{ color: theme.text, fontSize: 16, lineHeight: 23, maxHeight: 130, minHeight: 48, paddingHorizontal: 9, paddingTop: 10, fontFamily: "Inter" }}
                onSubmitEditing={() => void send()}
                blurOnSubmit={false}
              />
              <View style={[ui.row, { justifyContent: "space-between", paddingTop: 5 }]}>
                <Pressable accessibilityRole="button" accessibilityLabel="Attach a document" onPress={() => void chooseFile()} style={ui.iconButton}>
                  <Ionicons name="attach-outline" size={22} color={theme.text} />
                </Pressable>
                <Text style={[ui.muted, { flex: 1, paddingHorizontal: 8 }]} numberOfLines={1}>{modelLabel || "Select a model"}</Text>
                {sending ? (
                  streamActive ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Stop generation" onPress={stop} style={[ui.iconButton, { backgroundColor: theme.surfaceRaised }]}>
                      <Ionicons name="stop" size={18} color={theme.danger} />
                    </Pressable>
                  ) : (
                    <View style={[ui.iconButton, { backgroundColor: theme.surfaceRaised }]}>
                      <ActivityIndicator color={theme.accent} />
                    </View>
                  )
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Send message"
                    disabled={!draft.trim() && attachments.length === 0}
                    onPress={() => void send()}
                    style={[ui.iconButton, { backgroundColor: theme.accent, opacity: !draft.trim() && !attachments.length ? 0.45 : 1 }]}
                  >
                    <Ionicons name="arrow-up" size={22} color={theme.accentText} />
                  </Pressable>
                )}
              </View>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
      <Modal visible={pickerVisible} transparent animationType="slide" onRequestClose={() => setPickerVisible(false)}>
        <Pressable onPress={() => setPickerVisible(false)} style={{ flex: 1, backgroundColor: "#0009", justifyContent: "flex-end" }}>
          <Pressable onPress={(event) => event.stopPropagation()} style={{ backgroundColor: theme.surface, padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "72%" }}>
            <Text style={[ui.title, { fontSize: 20, marginBottom: 14 }]}>Choose a model</Text>
            <FlatList
              data={models}
              keyExtractor={(model) => model.id}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setModelId(item.id);
                    setPickerVisible(false);
                  }}
                  style={[ui.row, { paddingVertical: 13, justifyContent: "space-between" }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={ui.text}>{item.name || item.id}</Text>
                    {item.name && <Text style={ui.muted}>{item.id}</Text>}
                  </View>
                  {item.id === modelId && <Ionicons name="checkmark" size={19} color={theme.accent} />}
                </Pressable>
              )}
              ListEmptyComponent={<Text style={ui.muted}>No models are available to this account.</Text>}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const markdownStyles = {
    body: { color: theme.text, fontSize: 15, lineHeight: 23 },
    paragraph: { marginTop: 0, marginBottom: 8 },
    code_inline: { backgroundColor: "#303030", color: theme.accent, borderRadius: 5 },
    code_block: { backgroundColor: "#111", color: theme.text, borderRadius: 10, padding: 12 },
    fence: { backgroundColor: "#111", color: theme.text, borderRadius: 10, padding: 12 },
    link: { color: theme.accent },
    blockquote: { borderLeftColor: theme.accent, backgroundColor: "#252525" },
  };
  return (
    <View style={{ alignSelf: isUser ? "flex-end" : "stretch", maxWidth: isUser ? "92%" : "100%", gap: 6 }}>
      <View style={[ui.card, { backgroundColor: isUser ? "#242424" : "transparent", borderColor: isUser ? "#343434" : "transparent", padding: isUser ? 15 : 2, borderRadius: 18 }]}>
        {message.content ? (
          <Markdown style={markdownStyles}>{message.content}</Markdown>
        ) : (
          <ActivityIndicator color={theme.accent} />
        )}
      </View>
      {message.files?.map((file, index) => (
        <Text key={index} style={ui.muted}>Attachment: {String(file.name ?? file.filename ?? "file")}</Text>
      ))}
    </View>
  );
}
