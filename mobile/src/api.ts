import { fetch as expoFetch } from "expo/fetch";

export const DEFAULT_ORIGIN = "https://open-webui.mcplinux.dev";

export type CredentialKind = "session" | "apiKey";
export type SessionUser = {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  permissions?: Record<string, unknown>;
  profile_image_url?: string;
  expires_at?: number | null;
  [key: string]: unknown;
};

export type ServerInfo = {
  name: string;
  version: string;
  status?: boolean;
  features?: Record<string, unknown>;
};

export type Model = {
  id: string;
  name?: string;
  info?: { id?: string; name?: string };
  [key: string]: unknown;
};

export type ChatSummary = {
  id: string;
  title?: string;
  updated_at?: number;
  created_at?: number;
  pinned?: boolean;
  archived?: boolean;
  folder_id?: string | null;
  [key: string]: unknown;
};

export type ChatRecord = ChatSummary & {
  chat: {
    history?: { messages?: Record<string, ChatMessage>; currentId?: string | null };
    models?: string[];
    [key: string]: unknown;
  };
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: number;
  parentId?: string | null;
  childrenIds?: string[];
  model?: string;
  done?: boolean;
  files?: Array<Record<string, unknown>>;
  [key: string]: unknown;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function normalizeOrigin(value: string): string {
  const parsed = new URL(value.trim());
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !(localHost && parsed.protocol === "http:")) {
    throw new Error("Use an HTTPS address for the Open WebUI server.");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("Enter only the server address, without credentials or URL parameters.");
  }
  return parsed.toString().replace(/\/+$/, "");
}

function errorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;
    if (typeof data.detail === "string") return data.detail;
    if (typeof data.message === "string") return data.message;
  }
  return fallback;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: unknown = text;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    // Keep plain-text server errors readable.
  }
  if (!response.ok) {
    if (response.status === 401) {
      throw new ApiError("Your session expired or the credential was rejected. Sign in again.", 401);
    }
    if (response.status === 403) {
      throw new ApiError("The server denied this action. Check your account permissions or API-key endpoint access.", 403);
    }
    throw new ApiError(errorMessage(payload, `Server request failed (${response.status}).`), response.status);
  }
  return payload as T;
}

export async function request<T>(
  origin: string,
  credential: string | null,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (credential) headers.set("Authorization", `Bearer ${credential}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${normalizeOrigin(origin)}/api/v1${path}`, { ...init, headers });
  return parseResponse<T>(response);
}

export async function discoverServer(origin: string): Promise<ServerInfo> {
  const normalized = normalizeOrigin(origin);
  const response = await fetch(`${normalized}/api/config`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new ApiError(`The server check failed (${response.status}).`, response.status);
  const info = (await response.json()) as ServerInfo;
  if (!info?.status || !info?.version) {
    throw new Error("This address did not return an Open WebUI server configuration.");
  }
  return info;
}

export async function validateCredential(origin: string, credential: string): Promise<SessionUser> {
  return request<SessionUser>(origin, credential, "/auths/");
}

export async function passwordSignIn(origin: string, email: string, password: string) {
  const normalized = normalizeOrigin(origin);
  const response = await fetch(`${normalized}/api/v1/auths/signin`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  return parseResponse<{ token: string; expires_at?: number | null } & SessionUser>(response);
}

export async function listModels(origin: string, credential: string): Promise<Model[]> {
  const response = await request<{ items?: Model[] } | Model[]>(origin, credential, "/models/list?page=1");
  return Array.isArray(response) ? response : response.items ?? [];
}

export async function listChats(
  origin: string,
  credential: string,
  filter: "all" | "pinned" | "archived" | "shared",
  search: string,
): Promise<ChatSummary[]> {
  if (search.trim()) {
    return request<ChatSummary[]>(
      origin,
      credential,
      `/chats/search?text=${encodeURIComponent(search.trim())}&page=1`,
    );
  }
  const path = {
    all: "/chats/?page=1&include_pinned=true&include_folders=true",
    pinned: "/chats/pinned",
    archived: "/chats/archived",
    shared: "/chats/shared",
  }[filter];
  return request<ChatSummary[]>(origin, credential, path);
}

export async function getChat(origin: string, credential: string, id: string) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}`);
}

export async function createChat(origin: string, credential: string, modelId: string) {
  return request<ChatRecord>(origin, credential, "/chats/new", {
    method: "POST",
    body: JSON.stringify({
      chat: { models: [modelId], history: { messages: {}, currentId: null } },
      folder_id: null,
    }),
  });
}

export async function saveChat(
  origin: string,
  credential: string,
  id: string,
  chat: Record<string, unknown>,
) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}`, {
    method: "POST",
    body: JSON.stringify({ chat }),
  });
}

export async function deleteChat(origin: string, credential: string, id: string) {
  return request<boolean>(origin, credential, `/chats/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function archiveChat(origin: string, credential: string, id: string) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}/archive`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function pinChat(origin: string, credential: string, id: string) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}/pin`, {
    method: "POST",
  });
}

export async function cloneChat(origin: string, credential: string, id: string, title?: string) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}/clone`, {
    method: "POST",
    body: JSON.stringify(title ? { title } : {}),
  });
}

export async function shareChat(origin: string, credential: string, id: string) {
  return request<ChatRecord>(origin, credential, `/chats/${encodeURIComponent(id)}/share`, {
    method: "POST",
  });
}

export async function uploadFile(
  origin: string,
  credential: string,
  file: { uri: string; name: string; mimeType?: string },
) {
  const form = new FormData();
  form.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType ?? "application/octet-stream",
  } as unknown as Blob);
  return request<Record<string, unknown>>(origin, credential, "/files/", {
    method: "POST",
    body: form,
  });
}

export async function signOut(origin: string, credential: string) {
  return request<unknown>(origin, credential, "/auths/signout", { method: "POST" });
}

export async function streamCompletion(
  origin: string,
  credential: string,
  payload: Record<string, unknown>,
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<string> {
  const response = await expoFetch(`${normalizeOrigin(origin)}/api/chat/completions`, {
    method: "POST",
    signal,
    headers: {
      Accept: "text/event-stream",
      Authorization: `Bearer ${credential}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.text();
    let detail: unknown = body;
    try {
      detail = JSON.parse(body);
    } catch {
      // Keep the server's plain-text message.
    }
    throw new ApiError(errorMessage(detail, `Chat request failed (${response.status}).`), response.status);
  }
  if (!response.body) throw new Error("This Expo runtime does not expose streaming response bodies.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let complete = "";
  const consume = (line: string) => {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    try {
      const event = JSON.parse(data) as {
        choices?: Array<{ delta?: { content?: string | Array<{ text?: string }> } }>;
      };
      const content = event.choices?.[0]?.delta?.content;
      const text =
        typeof content === "string"
          ? content
          : Array.isArray(content)
            ? content.map((part) => part.text ?? "").join("")
            : "";
      if (text) {
        complete += text;
        onText(complete);
      }
    } catch {
      // Ignore non-JSON event payloads such as provider status messages.
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() ?? "";
      for (const line of lines) consume(line);
      if (done) break;
    }
    if (pending) consume(pending);
  } finally {
    reader.releaseLock();
  }
  return complete;
}
