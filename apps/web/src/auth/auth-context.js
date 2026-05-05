import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getMe } from "@/api/auth";
import { getSupabaseClient } from "@/lib/supabase";
const AuthContext = createContext(null);
function getErrorMessage(error) {
    return error instanceof Error ? error.message : "Authentication failed.";
}
export function AuthProvider({ children }) {
    const [state, setState] = useState({
        status: "loading",
        session: null,
        appUser: null,
        errorMessage: null,
    });
    const syncRequestRef = useRef(0);
    const syncSession = useCallback(async (session) => {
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
        }
        catch (error) {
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
            }
            catch (error) {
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
    const setAppUser = useCallback((appUser) => {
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
    const value = useMemo(() => ({
        status: state.status,
        session: state.session,
        accessToken: state.session?.access_token ?? null,
        appUser: state.appUser,
        errorMessage: state.errorMessage,
        refreshAppUser,
        setAppUser,
        signOut,
    }), [refreshAppUser, setAppUser, signOut, state]);
    return _jsx(AuthContext.Provider, { value: value, children: children });
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider.");
    }
    return context;
}
