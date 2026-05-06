import { jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { appUserQueryOptions, useAppUserQuery } from "@/api/auth/hooks";
import { getSupabaseClient } from "@/lib/supabase";
const AuthContext = createContext(null);
function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Authentication failed.";
}
function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({
    isBootstrapping: true,
    session: null
  });
  const accessToken = state.session?.access_token ?? null;
  const appUserQuery = useAppUserQuery(accessToken);
  useEffect(() => {
    let isActive = true;
    async function bootstrapSession() {
      try {
        const supabase = getSupabaseClient();
        const { data: data2, error } = await supabase.auth.getSession();
        if (!isActive) {
          return;
        }
        if (error) {
          throw error;
        }
        setState({
          isBootstrapping: false,
          session: data2.session
        });
      } catch (error) {
        if (!isActive) {
          return;
        }
        setState({
          isBootstrapping: false,
          session: null
        });
      }
    }
    void bootstrapSession();
    const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
      setState({
        isBootstrapping: false,
        session
      });
    });
    return () => {
      isActive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const status = state.isBootstrapping ? "loading" : state.session ? appUserQuery.isLoading ? "loading" : "authenticated" : "anonymous";
  const refreshAppUser = useCallback(async () => {
    if (!state.session) {
      setState({
        isBootstrapping: false,
        session: null
      });
      return null;
    }
    return queryClient.fetchQuery(appUserQueryOptions(state.session.access_token));
  }, [queryClient, state.session]);
  const setAppUser = useCallback((appUser) => {
    if (!accessToken) {
      return;
    }
    queryClient.setQueryData(appUserQueryOptions(accessToken).queryKey, appUser ?? void 0);
  }, [accessToken, queryClient]);
  const signOut = useCallback(async () => {
    await getSupabaseClient().auth.signOut();
    await queryClient.cancelQueries({
      queryKey: ["auth", "app-user"]
    });
    queryClient.removeQueries({
      queryKey: ["auth", "app-user"]
    });
    setState({
      isBootstrapping: false,
      session: null
    });
  }, [queryClient]);
  const value = useMemo(
    () => ({
      status,
      session: state.session,
      accessToken,
      appUser: appUserQuery.data ?? null,
      errorMessage: appUserQuery.error ? getErrorMessage(appUserQuery.error) : null,
      refreshAppUser,
      setAppUser,
      signOut
    }),
    [accessToken, appUserQuery.data, appUserQuery.error, refreshAppUser, setAppUser, signOut, state.session, status]
  );
  return /* @__PURE__ */ jsx(AuthContext.Provider, { value, children });
}
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
export {
  AuthProvider,
  useAuth
};
