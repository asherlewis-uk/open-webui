import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { secureStorage } from "./storage";
import {
  DEFAULT_ORIGIN,
  discoverServer,
  passwordSignIn,
  signOut as signOutApi,
  validateCredential,
  type CredentialKind,
  type ServerInfo,
  type SessionUser,
} from "./api";

const ORIGIN_KEY = "open-webui-origin";
const CREDENTIAL_KEY = "open-webui-credential";
const CREDENTIAL_KIND_KEY = "open-webui-credential-kind";

type AuthState = {
  origin: string;
  credential: string | null;
  credentialKind: CredentialKind;
  user: SessionUser | null;
  server: ServerInfo | null;
  ready: boolean;
  error: string | null;
  connect: (origin: string, mode: CredentialKind | "password", identity: string, secret: string) => Promise<void>;
  disconnect: () => Promise<void>;
  setError: (value: string | null) => void;
};

const Context = createContext<AuthState | null>(null);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [credential, setCredential] = useState<string | null>(null);
  const [credentialKind, setCredentialKind] = useState<CredentialKind>("session");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [server, setServer] = useState<ServerInfo | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedOrigin, savedCredential, savedKind] = await Promise.all([
          secureStorage.get(ORIGIN_KEY),
          secureStorage.get(CREDENTIAL_KEY),
          secureStorage.get(CREDENTIAL_KIND_KEY),
        ]);
        const nextOrigin = savedOrigin || DEFAULT_ORIGIN;
        if (!active) return;
        setOrigin(nextOrigin);
        if (savedCredential) {
          const [profile, serverInfo] = await Promise.all([
            validateCredential(nextOrigin, savedCredential),
            discoverServer(nextOrigin),
          ]);
          if (!active) return;
          setCredential(savedCredential);
          setCredentialKind(savedKind === "apiKey" ? "apiKey" : "session");
          setUser(profile);
          setServer(serverInfo);
        }
      } catch (cause) {
        await secureStorage.remove(CREDENTIAL_KEY);
        await secureStorage.remove(CREDENTIAL_KIND_KEY);
        if (active) setError(cause instanceof Error ? cause.message : "Could not restore the saved session.");
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(
    async (inputOrigin: string, mode: CredentialKind | "password", identity: string, secret: string) => {
      setError(null);
      const serverOrigin = inputOrigin.trim().replace(/\/+$/, "");
      const serverInfo = await discoverServer(serverOrigin);
      let token = secret.trim();
      let kind: CredentialKind = mode === "apiKey" ? "apiKey" : "session";
      if (mode === "password") {
        const result = await passwordSignIn(serverOrigin, identity, secret);
        token = result.token;
      }
      if (!token) throw new Error("Enter a credential to continue.");
      const profile = await validateCredential(serverOrigin, token);
      await Promise.all([
        secureStorage.set(ORIGIN_KEY, serverOrigin),
        secureStorage.set(CREDENTIAL_KEY, token),
        secureStorage.set(CREDENTIAL_KIND_KEY, kind),
      ]);
      setOrigin(serverOrigin);
      setCredential(token);
      setCredentialKind(kind);
      setUser(profile);
      setServer(serverInfo);
    },
    [],
  );

  const disconnect = useCallback(async () => {
    if (credential && credentialKind === "session") {
      try {
        await signOutApi(origin, credential);
      } catch {
        // Always clear local credentials, even if the server session already expired.
      }
    }
    await secureStorage.remove(CREDENTIAL_KEY);
    await secureStorage.remove(CREDENTIAL_KIND_KEY);
    setCredential(null);
    setUser(null);
    setServer(null);
    setError(null);
  }, [credential, credentialKind, origin]);

  const value = useMemo(
    () => ({ origin, credential, credentialKind, user, server, ready, error, connect, disconnect, setError }),
    [origin, credential, credentialKind, user, server, ready, error, connect, disconnect],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
