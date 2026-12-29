import { request } from "./api";

export type WorkspaceArea = {
  id: string;
  title: string;
  subtitle: string;
  endpoint: string;
  permission?: string;
  adminOnly?: boolean;
  kind: "resource" | "configuration" | "analytics" | "evaluations";
};

export type WorkspaceRecord = Record<string, unknown> & { id: string };

export const workspaceAreas: WorkspaceArea[] = [
  {
    id: "models",
    title: "Models & assistants",
    subtitle: "Edit workspace model profiles, parameters, and assistant metadata.",
    endpoint: "/api/v1/models",
    permission: "workspace.models",
    kind: "resource",
  },
  {
    id: "prompts",
    title: "Prompts",
    subtitle: "Create and update reusable prompt commands and presets.",
    endpoint: "/api/v1/prompts",
    permission: "workspace.prompts",
    kind: "resource",
  },
  {
    id: "knowledge",
    title: "Knowledge collections",
    subtitle: "Manage collection names, descriptions, and access grants.",
    endpoint: "/api/v1/knowledge",
    permission: "workspace.knowledge",
    kind: "resource",
  },
  {
    id: "files",
    title: "Files",
    subtitle: "Browse your accessible files, rename them, or remove them.",
    endpoint: "/api/v1/files",
    kind: "resource",
  },
  {
    id: "tools",
    title: "Tools",
    subtitle: "Manage tool definitions and their source where you have write access.",
    endpoint: "/api/v1/tools",
    permission: "workspace.tools",
    kind: "resource",
  },
  {
    id: "functions",
    title: "Functions",
    subtitle: "Manage server functions and their source code.",
    endpoint: "/api/v1/functions",
    adminOnly: true,
    kind: "resource",
  },
  {
    id: "skills",
    title: "Skills",
    subtitle: "Create and update reusable skill instructions.",
    endpoint: "/api/v1/skills",
    permission: "workspace.skills",
    kind: "resource",
  },
  {
    id: "users",
    title: "Users",
    subtitle: "Review user accounts and update names, email addresses, or roles.",
    endpoint: "/api/v1/users",
    adminOnly: true,
    kind: "resource",
  },
  {
    id: "groups",
    title: "Groups",
    subtitle: "Create and maintain workspace groups and their permissions.",
    endpoint: "/api/v1/groups",
    adminOnly: true,
    kind: "resource",
  },
  {
    id: "configuration",
    title: "Configuration",
    subtitle: "Edit supported model defaults, connection options, and default permissions.",
    endpoint: "/api/v1/configs and /api/v1/users/default/permissions",
    adminOnly: true,
    kind: "configuration",
  },
  {
    id: "analytics",
    title: "Analytics",
    subtitle: "Review model usage and user activity returned by the server.",
    endpoint: "/api/v1/analytics/models and /api/v1/analytics/users",
    adminOnly: true,
    kind: "analytics",
  },
  {
    id: "evaluations",
    title: "Evaluations",
    subtitle: "Review model rankings and feedback, and update arena settings.",
    endpoint: "/api/v1/evaluations",
    adminOnly: true,
    kind: "evaluations",
  },
];

export function findWorkspaceArea(id: string): WorkspaceArea | undefined {
  return workspaceAreas.find((area) => area.id === id);
}

export function permissionEnabled(permissions: unknown, permission: string): boolean {
  const parts = permission.split(".");
  let value: unknown = permissions;
  for (const part of parts) {
    if (!value || typeof value !== "object" || !(part in value)) return false;
    value = (value as Record<string, unknown>)[part];
  }
  return value === true;
}

function objectList(value: unknown): WorkspaceRecord[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is WorkspaceRecord => Boolean(item && typeof item === "object" && "id" in item));
  }
  if (!value || typeof value !== "object") return [];
  const data = value as Record<string, unknown>;
  for (const key of ["items", "users", "entries", "models", "feedbacks"]) {
    if (Array.isArray(data[key])) return objectList(data[key]);
  }
  return [];
}

export function recordLabel(record: WorkspaceRecord): string {
  for (const key of ["name", "title", "filename", "email", "model_id", "command"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return record.id;
}

export function recordDetail(record: WorkspaceRecord): string | undefined {
  for (const key of ["description", "role", "type", "status"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

export function canWriteRecord(
  area: WorkspaceArea,
  record: WorkspaceRecord | null,
  user: { id: string; role?: string } | null,
): boolean {
  if (user?.role === "admin") return true;
  if (!record || !user) return false;
  return record.write_access === true || record.user_id === user.id;
}

export async function loadWorkspaceRecords(
  origin: string,
  credential: string,
  area: WorkspaceArea,
): Promise<WorkspaceRecord[]> {
  let result: unknown;
  switch (area.id) {
    case "models":
      result = await request(origin, credential, "/models/list?page=1");
      break;
    case "prompts":
      result = await request(origin, credential, "/prompts/list?page=1");
      break;
    case "knowledge":
      result = await request(origin, credential, "/knowledge/?page=1");
      break;
    case "files":
      result = await request(origin, credential, "/files/?page=1&content=false");
      break;
    case "tools":
      result = await request(origin, credential, "/tools/list");
      break;
    case "functions":
      result = await request(origin, credential, "/functions/list");
      break;
    case "skills":
      result = await request(origin, credential, "/skills/list?page=1");
      break;
    case "users":
      result = await request(origin, credential, "/users/?page=1");
      break;
    case "groups":
      result = await request(origin, credential, "/groups/");
      break;
    default:
      return [];
  }
  return objectList(result);
}

export async function loadSpecialValue(
  origin: string,
  credential: string,
  area: WorkspaceArea,
  mode: string,
): Promise<unknown> {
  if (area.id === "configuration") {
    const [permissions, modelSettings, connectionSettings] = await Promise.all([
      request(origin, credential, "/users/default/permissions"),
      request(origin, credential, "/configs/models"),
      request(origin, credential, "/configs/connections"),
    ]);
    return {
      default_permissions: permissions,
      models: modelSettings,
      connections: connectionSettings,
    };
  }
  if (area.id === "analytics") {
    if (mode === "users") return request(origin, credential, "/analytics/users?limit=50");
    return request(origin, credential, "/analytics/models");
  }
  if (area.id === "evaluations") {
    if (mode === "config") return request(origin, credential, "/evaluations/config");
    if (mode === "feedback") return request(origin, credential, "/evaluations/feedbacks/list?page=1");
    return request(origin, credential, "/evaluations/leaderboard");
  }
  return null;
}

export function initialRecord(areaId: string): Record<string, unknown> {
  switch (areaId) {
    case "models":
      return { id: "", name: "", base_model_id: null, meta: { description: "" }, params: {}, access_grants: [], is_active: true };
    case "prompts":
      return {
        command: "",
        name: "",
        content: "",
        data: {},
        meta: {},
        tags: [],
        access_grants: [],
        is_production: true,
      };
    case "knowledge":
      return { name: "", description: "", access_grants: [] };
    case "tools":
      return { id: "", name: "", content: "", meta: { description: "" }, access_grants: [] };
    case "functions":
      return { id: "", name: "", content: "", meta: { description: "" } };
    case "skills":
      return { id: "", name: "", description: "", content: "", meta: { tags: [] }, is_active: true, access_grants: [] };
    case "groups":
      return { name: "", description: "", permissions: {}, data: {} };
    default:
      return {};
  }
}

function formFor(areaId: string, value: Record<string, unknown>): Record<string, unknown> {
  switch (areaId) {
    case "models":
      return {
        id: value.id,
        base_model_id: value.base_model_id ?? null,
        name: value.name,
        meta: value.meta ?? {},
        params: value.params ?? {},
        access_grants: value.access_grants ?? [],
        is_active: value.is_active ?? true,
      };
    case "prompts":
      return {
        command: value.command,
        name: value.name,
        content: value.content,
        data: value.data ?? {},
        meta: value.meta ?? {},
        tags: value.tags ?? [],
        access_grants: value.access_grants ?? [],
        version_id: value.version_id ?? null,
        commit_message: value.commit_message ?? null,
        is_production: value.is_production ?? true,
      };
    case "knowledge":
      return { name: value.name, description: value.description ?? "", access_grants: value.access_grants ?? [] };
    case "tools":
      return { id: value.id, name: value.name, content: value.content, meta: value.meta ?? {}, access_grants: value.access_grants ?? [] };
    case "functions":
      return { id: value.id, name: value.name, content: value.content, meta: value.meta ?? {} };
    case "skills":
      return {
        id: value.id,
        name: value.name,
        description: value.description ?? "",
        content: value.content,
        meta: value.meta ?? { tags: [] },
        is_active: value.is_active ?? true,
        access_grants: value.access_grants ?? [],
      };
    case "users":
      return { name: value.name, email: value.email, role: value.role };
    case "groups":
      return { name: value.name, description: value.description ?? "", permissions: value.permissions ?? {}, data: value.data ?? {} };
    default:
      return value;
  }
}

export async function saveWorkspaceRecord(
  origin: string,
  credential: string,
  area: WorkspaceArea,
  value: Record<string, unknown>,
  isNew: boolean,
): Promise<void> {
  const id = typeof value.id === "string" ? value.id.trim() : "";
  const form = formFor(area.id, value);
  switch (area.id) {
    case "models":
      if (!id) throw new Error("A model ID is required.");
      await request(origin, credential, isNew ? "/models/create" : "/models/model/update", { method: "POST", body: JSON.stringify(form) });
      return;
    case "prompts":
      await request(origin, credential, isNew ? "/prompts/create" : `/prompts/id/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "knowledge":
      await request(origin, credential, isNew ? "/knowledge/create" : `/knowledge/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "tools":
      if (!id) throw new Error("A tool ID is required.");
      await request(origin, credential, isNew ? "/tools/create" : `/tools/id/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "functions":
      if (!id) throw new Error("A function ID is required.");
      await request(origin, credential, isNew ? "/functions/create" : `/functions/id/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "skills":
      if (!id) throw new Error("A skill ID is required.");
      await request(origin, credential, isNew ? "/skills/create" : `/skills/id/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "users":
      if (!id) throw new Error("A user must be selected.");
      await request(origin, credential, `/users/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "groups":
      await request(origin, credential, isNew ? "/groups/create" : `/groups/id/${encodeURIComponent(id)}/update`, { method: "POST", body: JSON.stringify(form) });
      return;
    case "files": {
      if (!id) throw new Error("A file must be selected.");
      const filename = typeof value.filename === "string" ? value.filename.trim() : "";
      if (!filename) throw new Error("A filename is required.");
      await request(origin, credential, `/files/${encodeURIComponent(id)}/rename`, { method: "POST", body: JSON.stringify({ filename }) });
      return;
    }
    default:
      throw new Error("This area does not support record editing.");
  }
}

export async function deleteWorkspaceRecord(
  origin: string,
  credential: string,
  area: WorkspaceArea,
  id: string,
): Promise<void> {
  const safeId = encodeURIComponent(id);
  switch (area.id) {
    case "models":
      await request(origin, credential, "/models/model/delete", { method: "POST", body: JSON.stringify({ id }) });
      return;
    case "prompts":
      await request(origin, credential, `/prompts/id/${safeId}/delete`, { method: "DELETE" });
      return;
    case "knowledge":
      await request(origin, credential, `/knowledge/${safeId}/delete`, { method: "DELETE" });
      return;
    case "tools":
      await request(origin, credential, `/tools/id/${safeId}/delete`, { method: "DELETE" });
      return;
    case "functions":
      await request(origin, credential, `/functions/id/${safeId}/delete`, { method: "DELETE" });
      return;
    case "skills":
      await request(origin, credential, `/skills/id/${safeId}/delete`, { method: "DELETE" });
      return;
    case "users":
      await request(origin, credential, `/users/${safeId}`, { method: "DELETE" });
      return;
    case "groups":
      await request(origin, credential, `/groups/id/${safeId}/delete`, { method: "DELETE" });
      return;
    case "files":
      await request(origin, credential, `/files/${safeId}`, { method: "DELETE" });
      return;
    default:
      throw new Error("This area does not support record deletion.");
  }
}

export async function saveSpecialValue(
  origin: string,
  credential: string,
  area: WorkspaceArea,
  value: unknown,
): Promise<void> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Enter a JSON object before saving.");
  }
  const data = value as Record<string, unknown>;
  if (area.id === "configuration") {
    if (!data.default_permissions || !data.models || !data.connections) {
      throw new Error("Configuration must include default_permissions, models, and connections.");
    }
    await request(origin, credential, "/users/default/permissions", {
      method: "POST",
      body: JSON.stringify(data.default_permissions),
    });
    await request(origin, credential, "/configs/models", { method: "POST", body: JSON.stringify(data.models) });
    await request(origin, credential, "/configs/connections", { method: "POST", body: JSON.stringify(data.connections) });
    return;
  }
  if (area.id === "evaluations") {
    await request(origin, credential, "/evaluations/config", { method: "POST", body: JSON.stringify(data) });
    return;
  }
  throw new Error("This area is read-only.");
}
