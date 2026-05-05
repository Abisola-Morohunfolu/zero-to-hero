import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { getMe, type AppUserResponse } from "@/api/auth";
import { getSupabaseClient } from "@/lib/supabase";

type AuthStatus = "loading" | "anonymous" | "authenticated";

type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  accessToken: string | null;
  appUser: AppUserResponse | null;
  errorMessage: string | null;
  refreshAppUser: () => Promise<AppUserResponse | null>;
  setAppUser: (appUser: AppUserResponse | null) => void;
  signOut: () => Promise<void>;
};

type AuthState = {
  status: AuthStatus;
  session: Session | null;
  appUser: AppUserResponse | null;
  errorMessage: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Authentication failed.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: "loading",
    session: null,
    appUser: null,
    errorMessage: null,
  });
  const syncRequestRef = useRef(0);

  const syncSession = useCallback(async (session: Session | null) => {
    const requestId = ++syncRequestRef.current;

    if (!session) {
      setState({
        status: "anonymous",
        session: null,
        appUser: null,
        errorMessage: null,
      });
      return null;
    }

    setState((previousState) => ({
      ...previousState,
      status: "loading",
      session,
      errorMessage: null,
    }));

    try {
      const appUser = await getMe(session.access_token);

      if (syncRequestRef.current !== requestId) {
        return appUser;
      }

      setState({
        status: "authenticated",
        session,
        appUser,
        errorMessage: null,
      });

      return appUser;
    } catch (error) {
      if (syncRequestRef.current !== requestId) {
        return null;
      }

      setState({
        status: "authenticated",
        session,
        appUser: null,
        errorMessage: getErrorMessage(error),
      });

      return null;
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    async function bootstrapSession() {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.getSession();

        if (!isActive) {
          return;
        }

        if (error) {
          throw error;
        }

        await syncSession(data.session);
      } catch (error) {
        if (!isActive) {
          return;
        }

        setState({
          status: "anonymous",
          session: null,
          appUser: null,
          errorMessage: getErrorMessage(error),
        });
      }
    }

    void bootstrapSession();

    const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
      void syncSession(session);
    });

    return () => {
      isActive = false;
      data.subscription.unsubscribe();
    };
  }, [syncSession]);

  const refreshAppUser = useCallback(async () => {
    if (!state.session) {
      setState({
        status: "anonymous",
        session: null,
        appUser: null,
        errorMessage: null,
      });
      return null;
    }

    return syncSession(state.session);
  }, [state.session, syncSession]);

  const setAppUser = useCallback((appUser: AppUserResponse | null) => {
    syncRequestRef.current += 1;
    setState((previousState) => ({
      ...previousState,
      status: previousState.session ? "authenticated" : previousState.status,
      appUser,
      errorMessage: null,
    }));
  }, []);

  const signOut = useCallback(async () => {
    syncRequestRef.current += 1;
    await getSupabaseClient().auth.signOut();
    setState({
      status: "anonymous",
      session: null,
      appUser: null,
      errorMessage: null,
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status: state.status,
      session: state.session,
      accessToken: state.session?.access_token ?? null,
      appUser: state.appUser,
      errorMessage: state.errorMessage,
      refreshAppUser,
      setAppUser,
      signOut,
    }),
    [refreshAppUser, setAppUser, signOut, state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
