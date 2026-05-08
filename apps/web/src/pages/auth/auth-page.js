import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { provisionUser } from "@/api/auth";
import { appUserQueryOptions } from "@/api/auth/hooks";
import { useAuth } from "@/auth/auth-context";
import { getRouteFromAppUser, getRouteFromProvisioningNextStep } from "@/lib/auth-routing";
import { getSupabaseClient } from "@/lib/supabase";
import { LoginForm } from "./login-form";
import { AuthShell, getProvisioningRole, getRoleCopy } from "./shared";
import { SignupForm } from "./signup-form";
export function AuthPage() {
    const search = useSearch({ from: "/auth" });
    const auth = useAuth();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [errorMessage, setErrorMessage] = useState(null);
    const [authOutcome, setAuthOutcome] = useState(null);
    const autoProvisionAttemptRef = useRef(null);
    const selectedRole = search.role === "recruiter" ? "recruiter" : "candidate";
    const mode = search.mode === "login" ? "login" : "signup";
    const { isCandidate, isSignup, headline, supportingCopy, ctaLabel, proTip } = getRoleCopy(selectedRole, mode);
    const emailRedirectTo = typeof window === "undefined" ? undefined : `${window.location.origin}/auth?role=${selectedRole}&mode=login`;
    const activeErrorMessage = errorMessage ?? auth.errorMessage;
    const existingDestination = auth.appUser ? getRouteFromAppUser(auth.appUser) : null;
    useEffect(() => {
        if (auth.status !== "authenticated" || !auth.appUser || !auth.accessToken) {
            return;
        }
        const destination = getRouteFromAppUser(auth.appUser);
        if (!destination) {
            if (auth.appUser.user.platformRole) {
                return;
            }
            const intendedRole = getProvisioningRole(auth.appUser.user.userMetadata, selectedRole);
            const attemptKey = `${auth.appUser.user.id}:${intendedRole}`;
            if (autoProvisionAttemptRef.current === attemptKey) {
                return;
            }
            autoProvisionAttemptRef.current = attemptKey;
            void (async () => {
                try {
                    setErrorMessage(null);
                    setAuthOutcome(null);
                    const provisionedUser = await provisionUser(auth.accessToken, {
                        intendedRole,
                    });
                    auth.setAppUser(provisionedUser);
                    const provisionedDestination = getRouteFromProvisioningNextStep(provisionedUser.provisioning.nextStep) ??
                        getRouteFromAppUser(provisionedUser);
                    if (provisionedDestination) {
                        await navigate({ to: provisionedDestination });
                        return;
                    }
                    setAuthOutcome({ kind: "provisioned", data: provisionedUser });
                }
                catch (error) {
                    setErrorMessage(error instanceof Error ? error.message : "Account provisioning failed.");
                }
            })();
            return;
        }
        autoProvisionAttemptRef.current = null;
        void navigate({ to: destination });
    }, [auth.accessToken, auth.appUser, auth.setAppUser, auth.status, navigate, selectedRole]);
    if (auth.status === "authenticated" && auth.appUser && existingDestination) {
        return null;
    }
    async function handleSignup(values) {
        const trimmedEmail = values.email.trim();
        const trimmedFirstName = values.firstName.trim();
        const trimmedLastName = values.lastName.trim();
        const trimmedOrganizationName = !isCandidate ? values.organizationName.trim() || undefined : undefined;
        setErrorMessage(null);
        setAuthOutcome(null);
        try {
            const supabase = getSupabaseClient();
            const { data, error } = await supabase.auth.signUp({
                email: trimmedEmail,
                password: values.password,
                options: {
                    emailRedirectTo,
                    data: {
                        intended_role: selectedRole,
                        first_name: trimmedFirstName || undefined,
                        last_name: trimmedLastName || undefined,
                        organization_name: trimmedOrganizationName,
                    },
                },
            });
            if (error) {
                throw error;
            }
            const accessToken = data.session?.access_token;
            if (!accessToken) {
                setAuthOutcome({
                    kind: "email_confirmation",
                    email: trimmedEmail,
                });
                return;
            }
            const provisionedUser = await provisionUser(accessToken, {
                intendedRole: selectedRole,
                firstName: trimmedFirstName || undefined,
                lastName: trimmedLastName || undefined,
                organizationName: trimmedOrganizationName,
            });
            auth.setAppUser(provisionedUser);
            const destination = getRouteFromProvisioningNextStep(provisionedUser.provisioning.nextStep) ??
                getRouteFromAppUser(provisionedUser);
            if (destination) {
                await navigate({ to: destination });
                return;
            }
            setAuthOutcome({ kind: "provisioned", data: provisionedUser });
        }
        catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "Authentication failed.");
        }
    }
    async function handleLogin(values) {
        const trimmedEmail = values.email.trim();
        setErrorMessage(null);
        setAuthOutcome(null);
        try {
            const { data, error } = await getSupabaseClient().auth.signInWithPassword({
                email: trimmedEmail,
                password: values.password,
            });
            if (error) {
                throw error;
            }
            const accessToken = data.session.access_token;
            const existingAppUser = await queryClient.fetchQuery(appUserQueryOptions(accessToken));
            if (existingAppUser.user.platformRole) {
                auth.setAppUser(existingAppUser);
                const destination = getRouteFromAppUser(existingAppUser);
                if (destination) {
                    await navigate({ to: destination });
                    return;
                }
                setErrorMessage(existingAppUser.user.accountStatus === "suspended"
                    ? "This account is suspended."
                    : "This account is signed in but does not have an available app destination.");
                return;
            }
            const intendedRole = getProvisioningRole(existingAppUser.user.userMetadata, selectedRole);
            const provisionedUser = await provisionUser(accessToken, {
                intendedRole,
            });
            auth.setAppUser(provisionedUser);
            const destination = getRouteFromProvisioningNextStep(provisionedUser.provisioning.nextStep) ??
                getRouteFromAppUser(provisionedUser);
            if (destination) {
                await navigate({ to: destination });
                return;
            }
            setAuthOutcome({ kind: "provisioned", data: provisionedUser });
        }
        catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "Authentication failed.");
        }
    }
    return (_jsx(AuthShell, { headline: headline, mode: mode, proTip: proTip, role: selectedRole, supportingCopy: supportingCopy, children: isSignup ? (_jsx(SignupForm, { activeErrorMessage: activeErrorMessage, authOutcome: authOutcome, isRecruiter: !isCandidate, onSubmit: handleSignup, submitLabel: ctaLabel })) : (_jsx(LoginForm, { activeErrorMessage: activeErrorMessage, authOutcome: authOutcome, onSubmit: handleLogin, submitLabel: ctaLabel })) }));
}
