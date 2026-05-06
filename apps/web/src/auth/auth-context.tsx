import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";

import { appUserQueryOptions, useAppUserQuery } from "@/api/auth/hooks";
import type { AppUserResponse } from "@/api/auth";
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
  isBootstrapping: boolean;
  session: Session | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Authentication failed.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({
    isBootstrapping: true,
    session: null,
  });
  const accessToken = state.session?.access_token ?? null;
  const appUserQuery = useAppUserQuery(accessToken);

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

        setState({
          isBootstrapping: false,
          session: data.session,
        });
      } catch (error) {
        if (!isActive) {
          return;
        }

        setState({
          isBootstrapping: false,
          session: null,
        });
      }
    }

    void bootstrapSession();

    const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
      setState({
        isBootstrapping: false,
        session,
      });
    });

    return () => {
      isActive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const status: AuthStatus = state.isBootstrapping
    ? "loading"
    : state.session
      ? appUserQuery.isLoading
        ? "loading"
        : "authenticated"
      : "anonymous";

  const refreshAppUser = useCallback(async () => {
    if (!state.session) {
      setState({
        isBootstrapping: false,
        session: null,
      });
      return null;
    }

    return queryClient.fetchQuery(appUserQueryOptions(state.session.access_token));
  }, [queryClient, state.session]);

  const setAppUser = useCallback((appUser: AppUserResponse | null) => {
    if (!accessToken) {
      return;
    }

    queryClient.setQueryData(appUserQueryOptions(accessToken).queryKey, appUser ?? undefined);
  }, [accessToken, queryClient]);

  const signOut = useCallback(async () => {
    await getSupabaseClient().auth.signOut();
    await queryClient.cancelQueries({
      queryKey: ["auth", "app-user"],
    });
    queryClient.removeQueries({
      queryKey: ["auth", "app-user"],
    });
    setState({
      isBootstrapping: false,
      session: null,
    });
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session: state.session,
      accessToken,
      appUser: appUserQuery.data ?? null,
      errorMessage: appUserQuery.error ? getErrorMessage(appUserQuery.error) : null,
      refreshAppUser,
      setAppUser,
      signOut,
    }),
    [accessToken, appUserQuery.data, appUserQuery.error, refreshAppUser, setAppUser, signOut, state.session, status],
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
