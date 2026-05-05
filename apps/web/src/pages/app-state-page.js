import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { requestRecruiterOrganizationReview } from "@/api/recruiter";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AUTH_APP_ROUTES, getRouteFromAppUser } from "@/lib/auth-routing";
function AppStatePage({ badge, title, description, details, children }) {
    const navigate = useNavigate();
    const auth = useAuth();
    const [isSigningOut, setIsSigningOut] = useState(false);
    const signOutRole = auth.appUser?.user.platformRole === "candidate" ? "candidate" : "recruiter";
    async function handleSignOut() {
        setIsSigningOut(true);
        try {
            await auth.signOut();
            await navigate({ to: "/auth", search: { role: signOutRole, mode: "login" } });
        }
        finally {
            setIsSigningOut(false);
        }
    }
    return (_jsx("main", { className: "min-h-screen bg-[#11161b] px-6 py-10 text-white sm:px-10 lg:px-16 lg:py-16", children: _jsx("div", { className: "mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center", children: _jsx(Card, { className: "w-full rounded-none border-[#24323d] bg-[#152028] text-white shadow-[0_30px_60px_rgba(0,0,0,0.25)]", children: _jsxs(CardContent, { className: "grid gap-10 p-8 lg:grid-cols-[1.2fr_0.8fr] lg:p-12", children: [_jsxs("section", { className: "space-y-6", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#d6ab54]", children: badge }), _jsxs("div", { className: "space-y-3", children: [_jsx("h1", { className: "font-display text-4xl leading-tight tracking-[-0.03em] text-white sm:text-5xl", children: title }), _jsx("p", { className: "max-w-2xl text-base leading-7 text-[#9ab0bf]", children: description })] }), _jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#d6ab54] px-6 text-[#11161b] hover:bg-[#c19846]", children: _jsx(Link, { to: "/", children: "View resources" }) }), _jsx(Button, { className: "rounded-[4px] border border-[#314656] bg-transparent px-6 text-white hover:bg-[#1d2b36]", disabled: isSigningOut, onClick: handleSignOut, type: "button", variant: "outline", children: isSigningOut ? "Signing out..." : "Sign out" })] }), children ? children : null] }), _jsxs("section", { className: "rounded-[4px] border border-[#24323d] bg-[#0f171d] p-6", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#6b7d89]", children: "Next steps" }), _jsx("div", { className: "mt-4 space-y-3", children: details.map((detail) => (_jsx(StepRow, { children: detail }, detail))) })] })] }) }) }) }));
}
function StepRow({ children }) {
    return (_jsxs("div", { className: "flex gap-3 rounded-[4px] border border-[#1d2a33] bg-[#111b22] px-4 py-3 text-sm leading-6 text-[#d6e3eb]", children: [_jsx("span", { className: "mt-[0.35rem] size-2 shrink-0 rounded-full bg-[#d6ab54]" }), _jsx("p", { children: children })] }));
}
function formatRecruiterStatus(value) {
    return value.replace("_", " ");
}
function useRecruiterStatusRefresh(expectedRoute) {
    const auth = useAuth();
    const navigate = useNavigate();
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastCheckedAt, setLastCheckedAt] = useState(null);
    const [refreshErrorMessage, setRefreshErrorMessage] = useState(null);
    const refreshInFlightRef = useRef(false);
    const currentOrganization = auth.appUser?.organizations[0] ?? null;
    const refreshApprovalState = useCallback(async () => {
        if (refreshInFlightRef.current) {
            return;
        }
        refreshInFlightRef.current = true;
        setIsRefreshing(true);
        setRefreshErrorMessage(null);
        try {
            const appUser = await auth.refreshAppUser();
            setLastCheckedAt(new Date());
            if (!appUser) {
                setRefreshErrorMessage("The latest account state could not be loaded.");
                return;
            }
            const destination = getRouteFromAppUser(appUser);
            if (destination && destination !== expectedRoute) {
                await navigate({ to: destination });
            }
        }
        catch (error) {
            setRefreshErrorMessage(error instanceof Error ? error.message : "The latest account state could not be loaded.");
        }
        finally {
            refreshInFlightRef.current = false;
            setIsRefreshing(false);
        }
    }, [auth, expectedRoute, navigate]);
    useEffect(() => {
        const destination = auth.appUser ? getRouteFromAppUser(auth.appUser) : null;
        if (destination && destination !== expectedRoute) {
            void navigate({ to: destination });
        }
    }, [auth.appUser, expectedRoute, navigate]);
    useEffect(() => {
        void refreshApprovalState();
        const intervalId = window.setInterval(() => {
            if (document.visibilityState !== "visible") {
                return;
            }
            void refreshApprovalState();
        }, 15000);
        return () => {
            window.clearInterval(intervalId);
        };
    }, [refreshApprovalState]);
    return {
        currentOrganization,
        isRefreshing,
        lastCheckedAt,
        refreshErrorMessage,
        refreshApprovalState,
    };
}
export function CandidateOnboardingPage() {
    return (_jsx(AppStatePage, { badge: "Candidate onboarding", description: "Your account is ready. The next step is completing profile and readiness basics so recruiter-facing signals are populated.", details: [
            "Complete your profile basics, work authorization, and target role.",
            "Add education, experience, and skills to improve profile completion.",
            "Upload your CV and start the readiness checklist.",
        ], title: "Finish building your candidate profile." }));
}
export function CandidateDashboardPage() {
    return (_jsx(AppStatePage, { badge: "Candidate dashboard", description: "Your candidate onboarding state is marked complete. This route is the handoff point for the real dashboard once that feature is built.", details: [
            "Review readiness progress and next actions.",
            "Browse student-friendly and early-career opportunities.",
            "Track applications and verification updates from one place.",
        ], title: "Your dashboard is the next destination." }));
}
export function RecruiterSetupPage() {
    return (_jsx(AppStatePage, { badge: "Recruiter setup", description: "Your account exists, but the organization setup is incomplete. This route is where company profile and hiring setup should begin.", details: [
            "Add the remaining company profile and hiring context.",
            "Confirm who should belong to the recruiter organization.",
            "Prepare the first vacancy draft for moderation.",
        ], title: "Finish setting up your recruiter workspace." }));
}
export function RecruiterPendingReviewPage() {
    const { currentOrganization, isRefreshing, lastCheckedAt, refreshErrorMessage, refreshApprovalState } = useRecruiterStatusRefresh(AUTH_APP_ROUTES.recruiterPendingReview);
    return (_jsx(AppStatePage, { badge: "Pending review", description: `${currentOrganization?.name ?? "Your recruiter organization"} is waiting for approval before candidate discovery and publishing are enabled.`, details: [
            "Your recruiter account is active but not yet approved.",
            "This page refreshes your approval state automatically while it remains open.",
            "Once approval is granted, this route will send you to the recruiter dashboard automatically.",
        ], title: "Your recruiter account is waiting for approval.", children: _jsxs("div", { className: "space-y-4 rounded-[4px] border border-[#24323d] bg-[#0f171d] p-5", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#6b7d89]", children: "Review status" }), _jsx("p", { className: "text-sm leading-6 text-[#d6e3eb]", children: currentOrganization
                                ? `${currentOrganization.name} is currently marked as ${formatRecruiterStatus(currentOrganization.recruiterStatus)}.`
                                : "Your recruiter organization is still being resolved from the latest account state." })] }), _jsxs("div", { className: "space-y-2 text-sm text-[#9ab0bf]", children: [_jsx("p", { children: lastCheckedAt ? `Last checked ${lastCheckedAt.toLocaleTimeString()}.` : "Checking approval state..." }), _jsx("p", { children: "Keep this page open or refresh manually if you want to pick up a review decision immediately." })] }), refreshErrorMessage ? (_jsx("p", { className: "rounded-[4px] border border-[#5b2722] bg-[#2b1715] px-4 py-3 text-sm text-[#f4b5aa]", children: refreshErrorMessage })) : null, _jsx(Button, { className: "rounded-[4px] bg-[#d6ab54] px-6 text-[#11161b] hover:bg-[#c19846]", disabled: isRefreshing, onClick: () => {
                        void refreshApprovalState();
                    }, type: "button", children: isRefreshing ? "Refreshing..." : "Refresh approval status" })] }) }));
}
export function RecruiterReviewUpdatePage() {
    const { currentOrganization, isRefreshing, lastCheckedAt, refreshErrorMessage, refreshApprovalState } = useRecruiterStatusRefresh(AUTH_APP_ROUTES.recruiterRejected);
    const auth = useAuth();
    const [resubmissionNote, setResubmissionNote] = useState("");
    const [requestErrorMessage, setRequestErrorMessage] = useState(null);
    const [isRequestingReview, setIsRequestingReview] = useState(false);
    async function handleRequestReviewAgain() {
        if (!auth.accessToken || !currentOrganization) {
            setRequestErrorMessage("The recruiter organization could not be resolved for resubmission.");
            return;
        }
        setIsRequestingReview(true);
        setRequestErrorMessage(null);
        try {
            await requestRecruiterOrganizationReview(auth.accessToken, currentOrganization.id, {
                note: resubmissionNote.trim() || undefined,
            });
            setResubmissionNote("");
            await refreshApprovalState();
        }
        catch (error) {
            setRequestErrorMessage(error instanceof Error ? error.message : "The recruiter review request failed.");
        }
        finally {
            setIsRequestingReview(false);
        }
    }
    return (_jsx(AppStatePage, { badge: "Review update", description: `${currentOrganization?.name ?? "Your recruiter organization"} needs changes before dashboard access and live recruiting actions can be enabled.`, details: [
            "Review the latest admin note and update the organization details that blocked approval.",
            "This page refreshes your account state automatically while it remains open.",
            "If an admin moves the organization back to review or approves it, this route will send you to the right destination automatically.",
        ], title: "Your recruiter organization needs updates.", children: _jsxs("div", { className: "space-y-4 rounded-[4px] border border-[#5b2722] bg-[#2b1715] p-5", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#f4b5aa]", children: "Latest review" }), _jsx("p", { className: "text-sm leading-6 text-[#f6d1c9]", children: currentOrganization
                                ? `${currentOrganization.name} is currently marked as ${formatRecruiterStatus(currentOrganization.recruiterStatus)}.`
                                : "Your recruiter organization is still being resolved from the latest account state." })] }), _jsxs("div", { className: "space-y-2 rounded-[4px] border border-[#6b3029] bg-[#351c19] px-4 py-3", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#f4b5aa]", children: "Admin note" }), _jsx("p", { className: "text-sm leading-6 text-[#f6d1c9]", children: currentOrganization?.latestReview?.note?.trim() ||
                                "No note was attached to the latest review. Contact the admin team for clarification before resubmitting." })] }), _jsxs("div", { className: "space-y-2 text-sm text-[#f6d1c9]", children: [_jsx("p", { children: currentOrganization?.latestReview?.createdAt
                                ? `Last reviewed ${new Date(currentOrganization.latestReview.createdAt).toLocaleString()}.`
                                : "Waiting for the latest review record to load." }), _jsx("p", { children: lastCheckedAt ? `Last checked ${lastCheckedAt.toLocaleTimeString()}.` : "Checking review status..." })] }), _jsxs("label", { className: "block space-y-2", children: [_jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#f4b5aa]", children: "Response note" }), _jsx("textarea", { className: "min-h-24 w-full rounded-[4px] border border-[#7c3b33] bg-[#351c19] px-4 py-3 text-sm text-[#f6d1c9] outline-none transition-colors placeholder:text-[#d5968a] focus:border-[#f4b5aa] focus:ring-2 focus:ring-[#f4b5aa]/20", onChange: (event) => setResubmissionNote(event.target.value), placeholder: "Optional note for the next review cycle.", value: resubmissionNote })] }), refreshErrorMessage ? (_jsx("p", { className: "rounded-[4px] border border-[#7c3b33] bg-[#3b1f1b] px-4 py-3 text-sm text-[#ffd3cb]", children: refreshErrorMessage })) : null, requestErrorMessage ? (_jsx("p", { className: "rounded-[4px] border border-[#7c3b33] bg-[#3b1f1b] px-4 py-3 text-sm text-[#ffd3cb]", children: requestErrorMessage })) : null, _jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx(Button, { className: "rounded-[4px] bg-[#f4b5aa] px-6 text-[#2b1715] hover:bg-[#f0a79a]", disabled: isRequestingReview || isRefreshing || !currentOrganization, onClick: () => {
                                void handleRequestReviewAgain();
                            }, type: "button", children: isRequestingReview ? "Requesting..." : "Request review again" }), _jsx(Button, { className: "rounded-[4px] border border-[#f4b5aa] bg-transparent px-6 text-[#f6d1c9] hover:bg-[#44211d]", disabled: isRefreshing, onClick: () => {
                                void refreshApprovalState();
                            }, type: "button", variant: "outline", children: isRefreshing ? "Refreshing..." : "Refresh review status" })] })] }) }));
}
export function RecruiterDashboardPage() {
    return (_jsx(AppStatePage, { badge: "Recruiter dashboard", description: "Your recruiter organization is approved. This route is the handoff point for the real recruiter workspace.", details: [
            "Review open roles, candidate activity, and shortlist pipeline.",
            "Create or manage vacancies for the organization.",
            "Move candidates through saved, reviewing, interview, and offer stages.",
        ], title: "Your recruiter dashboard is ready." }));
}
