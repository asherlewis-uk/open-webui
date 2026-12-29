import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useAuth } from "../../src/auth";
import { request } from "../../src/api";
import {
  canWriteRecord,
  deleteWorkspaceRecord,
  findWorkspaceArea,
  initialRecord,
  loadSpecialValue,
  loadWorkspaceRecords,
  permissionEnabled,
  recordDetail,
  recordLabel,
  saveSpecialValue,
  saveWorkspaceRecord,
  type WorkspaceArea,
  type WorkspaceRecord,
} from "../../src/workspace-management";
import { ManagementView } from "../../src/management-view";
import { Header, Notice, Screen, ui } from "../../src/ui";
import { theme } from "../../src/theme";

function initialMode(area: WorkspaceArea | undefined) {
  if (area?.id === "analytics") return "models";
  if (area?.id === "evaluations") return "leaderboard";
  return "";
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Enter a JSON object.");
  }
  return value as Record<string, unknown>;
}

function toEditableRecord(record: WorkspaceRecord): Record<string, unknown> {
  const { user: _user, ...editable } = record;
  return editable;
}

export default function WorkspaceManagementScreen() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const area = useMemo(() => findWorkspaceArea(section || ""), [section]);
  const { origin, credential, user } = useAuth();
  const [permissions, setPermissions] = useState<unknown>(null);
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<WorkspaceRecord | null>(null);
  const [value, setValue] = useState("");
  const [mode, setMode] = useState(() => initialMode(area));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const isAdmin = user?.role === "admin";
  const featureAllowed = !area?.permission || isAdmin || permissionEnabled(permissions, area.permission);
  const selectedRecordId = selectedRecord?.id;

  const detailFor = useCallback(
    async (target: WorkspaceArea, record: WorkspaceRecord): Promise<WorkspaceRecord> => {
      if (!credential) return record;
      let fullRecord: unknown = record;
      const id = encodeURIComponent(record.id);
      if (target.id === "tools") fullRecord = await request(origin, credential, `/tools/id/${id}`);
      else if (target.id === "functions") fullRecord = await request(origin, credential, `/functions/id/${id}`);
      else if (target.id === "skills") fullRecord = await request(origin, credential, `/skills/id/${id}`);
      else if (target.id === "prompts") fullRecord = await request(origin, credential, `/prompts/id/${id}`);
      else if (target.id === "knowledge") fullRecord = await request(origin, credential, `/knowledge/${id}`);
      else if (target.id === "users") fullRecord = await request(origin, credential, `/users/${id}`);
      else if (target.id === "groups") fullRecord = await request(origin, credential, `/groups/id/${id}`);
      else if (target.id === "models") fullRecord = await request(origin, credential, `/models/model?id=${id}`);
      if (!fullRecord || typeof fullRecord !== "object") return record;
      return { ...record, ...(fullRecord as Record<string, unknown>) } as WorkspaceRecord;
    },
    [credential, origin],
  );

  const load = useCallback(async () => {
    if (!area || !credential) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (!area.adminOnly && area.permission && !isAdmin) {
        const nextPermissions = await request<unknown>(origin, credential, "/users/permissions");
        setPermissions(nextPermissions);
        if (!permissionEnabled(nextPermissions, area.permission)) {
          setRecords([]);
          setSelectedRecord(null);
          setValue("");
          setError("This workspace area is disabled for your account.");
          return;
        }
      } else if (area.adminOnly && !isAdmin) {
        setError("Administrator access is required for this area.");
        return;
      }

      if (area.kind === "resource") {
        const nextRecords = await loadWorkspaceRecords(origin, credential, area);
        setRecords(nextRecords);
        const preferred = selectedRecordId
          ? nextRecords.find((record) => record.id === selectedRecordId)
          : undefined;
        const nextSelected = preferred ?? nextRecords[0] ?? null;
        if (nextSelected) {
          const fullRecord = await detailFor(area, nextSelected);
          setSelectedRecord(fullRecord);
          setCreating(false);
          setValue(JSON.stringify(toEditableRecord(fullRecord), null, 2));
        } else {
          setSelectedRecord(null);
          setValue("");
          setCreating(false);
        }
      } else {
        const result = await loadSpecialValue(origin, credential, area, mode);
        setValue(JSON.stringify(result, null, 2));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load this workspace area.");
    } finally {
      setBusy(false);
    }
  }, [area, credential, detailFor, isAdmin, mode, origin, selectedRecordId]);

  useEffect(() => {
    setMode(initialMode(area));
    setRecords([]);
    setSelectedRecord(null);
    setValue("");
    setCreating(false);
    setPermissions(null);
  }, [section, area]);

  useEffect(() => {
    if (area && credential && (!area.adminOnly || isAdmin)) void load();
  }, [area, credential, isAdmin, load]);

  const selectRecord = useCallback(
    async (id: string) => {
      if (!area || !credential) return;
      const record = records.find((item) => item.id === id);
      if (!record) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      setCreating(false);
      try {
        const fullRecord = await detailFor(area, record);
        setSelectedRecord(fullRecord);
        setValue(JSON.stringify(toEditableRecord(fullRecord), null, 2));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Unable to open this record.");
      } finally {
        setBusy(false);
      }
    },
    [area, credential, detailFor, records],
  );

  const startNew = () => {
    if (!area) return;
    setCreating(true);
    setSelectedRecord(null);
    setNotice(null);
    setError(null);
    setValue(JSON.stringify(initialRecord(area.id), null, 2));
  };

  const save = async () => {
    if (!area || !credential) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const parsed = JSON.parse(value) as unknown;
      if (area.kind === "resource") {
        const record = asObject(parsed);
        if (area.id === "files" && creating) throw new Error("Files can be uploaded from chat; create is not available here.");
        if (!creating && !canWriteRecord(area, selectedRecord, user)) {
          throw new Error("The server marked this record as read-only.");
        }
        if (creating && (!area.permission || (!isAdmin && !permissionEnabled(permissions, area.permission)))) {
          throw new Error("The server has not granted permission to create records here.");
        }
        await saveWorkspaceRecord(origin, credential, area, record, creating);
        setNotice(creating ? "The new record was sent to the server." : "The record was updated on the server.");
        setCreating(false);
        await load();
      } else {
        if (!isAdmin) throw new Error("Administrator access is required to save settings.");
        await saveSpecialValue(origin, credential, area, parsed);
        setNotice("The supported settings were updated on the server.");
        await load();
      }
    } catch (cause) {
      if (cause instanceof SyntaxError) setError("The value is not valid JSON. Correct it before saving.");
      else setError(cause instanceof Error ? cause.message : "Unable to save this value.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () => {
    if (!area || !credential || !selectedRecord) return;
    const label = recordLabel(selectedRecord);
    Alert.alert("Delete this record?", `${label} will be removed from the server.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          setError(null);
          setNotice(null);
          try {
            await deleteWorkspaceRecord(origin, credential, area, selectedRecord.id);
            setNotice(`${label} was deleted from the server.`);
            setSelectedRecord(null);
            setCreating(false);
            setValue("");
            await load();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Unable to delete this record.");
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const switchMode = (nextMode: string) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  if (!area) {
    return (
      <Screen>
        <Header title="Workspace" back />
        <View style={[ui.content, { paddingTop: 24 }]}>
          <Notice danger>This workspace page is not available.</Notice>
          <Pressable onPress={() => router.replace("/workspace")} accessibilityRole="button">
            <Text style={{ color: theme.accent, fontWeight: "700" }}>Return to workspace</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  if (!credential) {
    return (
      <Screen>
        <Header title={area.title} back />
        <View style={[ui.content, { paddingTop: 24 }]}>
          <Notice>Connect to an Open WebUI server before loading permissions or managing workspace data.</Notice>
        </View>
      </Screen>
    );
  }

  if (area.adminOnly && !isAdmin) {
    return (
      <Screen>
        <Header title={area.title} back />
        <View style={[ui.content, { paddingTop: 24 }]}>
          <Notice danger>Administrator access is required for this area.</Notice>
        </View>
      </Screen>
    );
  }

  const selectedWritable =
    area.kind === "resource" &&
    (area.id === "files" || area.id === "functions" || area.id === "users" || area.id === "groups"
      ? isAdmin || canWriteRecord(area, selectedRecord, user)
      : canWriteRecord(area, selectedRecord, user) &&
        (area.id !== "tools" || isAdmin || permissionEnabled(permissions, "workspace.tools")));
  const canCreate =
    area.kind === "resource" &&
    area.id !== "files" &&
    (!area.permission || isAdmin || permissionEnabled(permissions, area.permission));
  const specialCanWrite =
    (area.id === "configuration" && isAdmin) ||
    (area.id === "evaluations" && mode === "config" && isAdmin);
  const readOnly =
    !featureAllowed ||
    (area.kind === "resource" && !creating && !selectedWritable) ||
    (area.kind !== "resource" && !specialCanWrite);
  const actions =
    area.kind === "resource"
      ? [
          ...(canCreate ? [{ label: "New record", onPress: startNew, disabled: busy }] : []),
          ...((creating || selectedWritable) ? [{ label: "Save changes", onPress: () => void save(), disabled: busy }] : []),
          ...(selectedRecord && selectedWritable && area.id !== "files"
            ? [{ label: "Delete record", onPress: confirmDelete, destructive: true, disabled: busy }]
            : selectedRecord && selectedWritable && area.id === "files"
              ? [{ label: "Delete file", onPress: confirmDelete, destructive: true, disabled: busy }]
              : []),
        ]
      : [
          ...(area.id === "analytics"
            ? [
                { label: "Show model usage", onPress: () => switchMode("models"), disabled: busy },
                { label: "Show user activity", onPress: () => switchMode("users"), disabled: busy },
              ]
            : []),
          ...(area.id === "evaluations"
            ? [
                { label: "Show leaderboard", onPress: () => switchMode("leaderboard"), disabled: busy },
                { label: "Show feedback", onPress: () => switchMode("feedback"), disabled: busy },
                { label: "Edit evaluation settings", onPress: () => switchMode("config"), disabled: busy },
              ]
            : []),
          ...(specialCanWrite ? [{ label: "Save settings", onPress: () => void save(), disabled: busy }] : []),
        ];

  return (
    <Screen>
      <Header title={area.title} back />
      {!featureAllowed ? (
        <View style={[ui.content, { paddingTop: 24 }]}>
          {error ? (
            <Notice danger>{error}</Notice>
          ) : permissions === null && area.permission && !isAdmin ? (
            <Notice>Checking server permissions…</Notice>
          ) : (
            <Notice danger>Your server permissions do not enable this workspace area.</Notice>
          )}
        </View>
      ) : (
        <ManagementView
          title={area.title}
          subtitle={
            area.id === "analytics"
              ? `${area.subtitle} Current view: ${mode === "users" ? "users" : "models"}.`
              : area.id === "evaluations"
                ? `${area.subtitle} Current view: ${mode === "config" ? "settings" : mode === "feedback" ? "feedback" : "leaderboard"}.`
                : area.id === "configuration"
                  ? `${area.subtitle} Secret-bearing configuration exports are not shown.`
                  : area.subtitle
          }
          value={value}
          onChangeValue={setValue}
          records={records.map((record) => ({ id: record.id, label: recordLabel(record), detail: recordDetail(record) }))}
          selectedId={creating ? null : selectedRecord?.id}
          onSelectRecord={(id) => void selectRecord(id)}
          busy={busy}
          error={error}
          notice={notice}
          readOnly={readOnly}
          onRefresh={() => void load()}
          actions={actions}
        />
      )}
    </Screen>
  );
}
