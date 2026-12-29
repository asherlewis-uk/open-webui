import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { theme } from "./theme";
import { ui } from "./ui";

type ManagementAction = {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
};

export type ManagementViewProps = {
  title: string;
  subtitle: string;
  value: string;
  onChangeValue: (value: string) => void;
  records?: Array<{ id: string; label: string; detail?: string }>;
  selectedId?: string | null;
  onSelectRecord?: (id: string) => void;
  busy?: boolean;
  error?: string | null;
  notice?: string | null;
  readOnly?: boolean;
  onRefresh: () => void;
  actions?: ManagementAction[];
};

export function ManagementView({
  title,
  subtitle,
  value,
  onChangeValue,
  records = [],
  selectedId,
  onSelectRecord,
  busy = false,
  error,
  notice,
  readOnly = false,
  onRefresh,
  actions = [],
}: ManagementViewProps) {
  const hasValue = value.trim().length > 0;

  return (
    <ScrollView
      style={ui.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowMark} />
            <Text style={styles.eyebrow}>WORKSPACE CONTROL</Text>
          </View>
          <Text style={ui.title}>{title}</Text>
          <Text style={[ui.subtitle, styles.subtitle]}>{subtitle}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={busy ? "Refreshing workspace data" : "Refresh workspace data"}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          hitSlop={4}
          onPress={onRefresh}
          style={({ pressed }) => [
            ui.iconButton,
            styles.refreshButton,
            pressed && !busy && styles.pressed,
            busy && styles.dimmed,
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={theme.accent} />
          ) : (
            <Ionicons name="refresh-outline" size={20} color={theme.accent} />
          )}
        </Pressable>
      </View>

      {readOnly ? (
        <View style={styles.permissionBanner}>
          <View style={styles.permissionIcon}>
            <Ionicons name="lock-closed-outline" size={17} color="#a9caff" />
          </View>
          <View style={styles.permissionCopy}>
            <Text style={styles.permissionTitle}>View only</Text>
            <Text style={styles.permissionText}>
              Editing is unavailable for this account. Server permissions remain in effect.
            </Text>
          </View>
        </View>
      ) : null}

      {error ? (
        <View style={styles.messageCard} accessibilityRole="alert">
          <View style={[styles.messageIcon, styles.errorIcon]}>
            <Ionicons name="alert-circle-outline" size={19} color={theme.danger} />
          </View>
          <View style={styles.messageCopy}>
            <Text style={[styles.messageTitle, styles.errorTitle]}>Could not update</Text>
            <Text style={styles.messageText}>{error}</Text>
          </View>
        </View>
      ) : null}

      {!error && notice ? (
        <View style={styles.messageCard} accessibilityRole="summary">
          <View style={[styles.messageIcon, styles.successIcon]}>
            <Ionicons name="checkmark-circle-outline" size={19} color="#91b9f6" />
          </View>
          <View style={styles.messageCopy}>
            <Text style={styles.messageTitle}>Changes saved</Text>
            <Text style={styles.messageText}>{notice}</Text>
          </View>
        </View>
      ) : null}

      {records.length > 0 && onSelectRecord ? (
        <View style={styles.recordsSection}>
          <Text style={styles.sectionLabel}>SERVER RECORDS · {records.length}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recordList}>
            {records.map((record) => {
              const selected = selectedId === record.id;
              return (
                <Pressable
                  key={record.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${record.label}${record.detail ? `, ${record.detail}` : ""}`}
                  onPress={() => onSelectRecord(record.id)}
                  style={({ pressed }) => [
                    styles.record,
                    selected && styles.recordSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text numberOfLines={1} style={[styles.recordLabel, selected && styles.recordLabelSelected]}>
                    {record.label}
                  </Text>
                  {record.detail ? <Text numberOfLines={1} style={styles.recordDetail}>{record.detail}</Text> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.editorCard}>
        <View style={styles.editorHeader}>
          <View style={styles.editorLabelGroup}>
            <Text style={styles.sectionLabel}>CONFIGURATION</Text>
            <Text style={styles.editorCaption}>
              {readOnly ? "Read-only value" : "JSON or plain value"}
            </Text>
          </View>
          <View style={styles.modePill}>
            <View style={[styles.modeDot, readOnly && styles.readOnlyDot]} />
            <Text style={styles.modeText}>{readOnly ? "LOCKED" : "EDITABLE"}</Text>
          </View>
        </View>

        {!hasValue ? (
          <View pointerEvents="none" style={styles.emptyHint}>
            <View style={styles.emptyIcon}>
              <Ionicons name="document-text-outline" size={20} color="#7798c3" />
            </View>
            <Text style={styles.emptyTitle}>Nothing to show yet</Text>
            <Text style={styles.emptyText}>
              Refresh to load the current server value.
            </Text>
          </View>
        ) : null}

        <TextInput
          accessibilityLabel={`${title} value`}
          accessibilityHint={
            readOnly
              ? "This value cannot be edited with the current account."
              : "Edit the configuration value."
          }
          autoCapitalize="none"
          autoCorrect={false}
          editable={!readOnly && !busy}
          multiline
          onChangeText={onChangeValue}
          scrollEnabled={false}
          selectionColor={theme.accent}
          spellCheck={false}
          style={[styles.editor, !hasValue && styles.editorEmpty, readOnly && styles.editorReadOnly]}
          textAlignVertical="top"
          value={value}
        />

        <View style={styles.editorFooter}>
          <View style={styles.trustMark}>
            <Ionicons name="shield-checkmark-outline" size={14} color="#82a8db" />
            <Text style={styles.trustText}>Server access rules apply</Text>
          </View>
          <Text style={styles.characterCount}>{value.length.toLocaleString()} chars</Text>
        </View>
      </View>

      {actions.length > 0 ? (
        <View style={styles.actionsSection}>
          <Text style={styles.sectionLabel}>AVAILABLE ACTIONS</Text>
          <View style={styles.actions}>
            {actions.map((action, index) => {
              const disabled = Boolean(action.disabled || busy);
              return (
                <Pressable
                  key={`${action.label}-${index}`}
                  accessibilityRole="button"
                  accessibilityState={{ disabled, busy }}
                  disabled={disabled}
                  onPress={action.onPress}
                  style={({ pressed }) => [
                    styles.actionButton,
                    action.destructive && styles.destructiveAction,
                    disabled && styles.dimmed,
                    pressed && !disabled && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.actionText,
                      action.destructive && styles.destructiveText,
                    ]}
                  >
                    {action.label}
                  </Text>
                  <Ionicons
                    name={action.destructive ? "warning-outline" : "arrow-forward"}
                    size={16}
                    color={action.destructive ? theme.danger : "#a8c7f4"}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 34,
    gap: 18,
  },
  heading: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  headingCopy: {
    flex: 1,
    gap: 7,
    paddingTop: 2,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 1,
  },
  eyebrowMark: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: theme.accent,
  },
  eyebrow: {
    color: "#88a9d2",
    fontFamily: "Inter",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.25,
  },
  subtitle: {
    maxWidth: 520,
  },
  refreshButton: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#30445f",
    backgroundColor: "#1d2938",
  },
  permissionBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#304765",
    backgroundColor: "#192432",
    padding: 14,
  },
  permissionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#263b56",
    alignItems: "center",
    justifyContent: "center",
  },
  permissionCopy: {
    flex: 1,
    gap: 3,
    paddingTop: 1,
  },
  permissionTitle: {
    color: "#d5e5fb",
    fontFamily: "Inter",
    fontSize: 13,
    fontWeight: "700",
  },
  permissionText: {
    color: "#a5b5ca",
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 18,
  },
  messageCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 15,
    backgroundColor: theme.surface,
    padding: 14,
  },
  messageIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  errorIcon: {
    backgroundColor: "#382524",
  },
  successIcon: {
    backgroundColor: "#20314a",
  },
  messageCopy: {
    flex: 1,
    gap: 3,
    paddingTop: 1,
  },
  messageTitle: {
    color: "#d2e2f9",
    fontFamily: "Inter",
    fontSize: 13,
    fontWeight: "700",
  },
  errorTitle: {
    color: "#ffaaa4",
  },
  messageText: {
    color: theme.muted,
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 18,
  },
  editorCard: {
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  editorHeader: {
    minHeight: 67,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  editorLabelGroup: {
    gap: 4,
  },
  sectionLabel: {
    color: "#9daaba",
    fontFamily: "Inter",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.05,
  },
  editorCaption: {
    color: theme.muted,
    fontFamily: "Inter",
    fontSize: 12,
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 28,
    paddingHorizontal: 9,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: "#35465b",
    backgroundColor: "#202a37",
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#82adf0",
  },
  readOnlyDot: {
    backgroundColor: "#959da8",
  },
  modeText: {
    color: "#bacde8",
    fontFamily: "Inter",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  emptyHint: {
    position: "absolute",
    zIndex: 1,
    top: 102,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 6,
  },
  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#202b39",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
  },
  emptyTitle: {
    color: "#d5dce5",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyText: {
    color: theme.muted,
    fontFamily: "Inter",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  editor: {
    minHeight: 250,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 20,
    color: "#dce4ef",
    backgroundColor: "#171b21",
    fontFamily: "Inter",
    fontSize: 13,
    lineHeight: 21,
    textAlignVertical: "top",
  },
  editorEmpty: {
    color: "transparent",
  },
  editorReadOnly: {
    color: "#c0c9d6",
  },
  editorFooter: {
    minHeight: 43,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
    backgroundColor: "#1d2127",
  },
  trustMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trustText: {
    color: "#9eacbe",
    fontFamily: "Inter",
    fontSize: 11,
  },
  characterCount: {
    color: "#7f8997",
    fontFamily: "Inter",
    fontSize: 10,
    fontVariant: ["tabular-nums"],
  },
  actionsSection: {
    gap: 10,
    paddingTop: 2,
  },
  recordsSection: {
    gap: 10,
  },
  recordList: {
    gap: 9,
    paddingVertical: 1,
  },
  record: {
    maxWidth: 210,
    minWidth: 132,
    minHeight: 54,
    justifyContent: "center",
    gap: 3,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 13,
    backgroundColor: theme.surface,
  },
  recordSelected: {
    borderColor: "#436a9d",
    backgroundColor: "#1b2a3c",
  },
  recordLabel: {
    color: theme.text,
    fontFamily: "Inter",
    fontSize: 12,
    fontWeight: "600",
  },
  recordLabelSelected: {
    color: "#d9e8fb",
  },
  recordDetail: {
    color: theme.muted,
    fontFamily: "Inter",
    fontSize: 10,
  },
  actions: {
    gap: 9,
  },
  actionButton: {
    minHeight: 50,
    paddingHorizontal: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#34475f",
    backgroundColor: "#1b2735",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  actionText: {
    flex: 1,
    color: "#d8e3f2",
    fontFamily: "Inter",
    fontSize: 14,
    fontWeight: "600",
  },
  destructiveAction: {
    borderColor: "#563532",
    backgroundColor: "#2b201f",
  },
  destructiveText: {
    color: "#ffaaa4",
  },
  dimmed: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
