import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { getRecruiterReviewQueue, reviewRecruiterOrganization, } from "@/api/admin";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
function formatContactName(organization) {
    const primaryContact = organization.primaryContact;
    if (!primaryContact) {
        return "No recruiter contact attached";
    }
    const fullName = [primaryContact.firstName, primaryContact.lastName].filter(Boolean).join(" ").trim();
    return fullName || "Unnamed recruiter contact";
}
function formatTimestamp(value) {
    if (!value) {
        return "No review history";
    }
    return new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}
export function AdminRecruiterReviewPage() {
    const auth = useAuth();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [notesByOrganizationId, setNotesByOrganizationId] = useState({});
    const [isSigningOut, setIsSigningOut] = useState(false);
    const accessToken = auth.accessToken;
    const queueQuery = useQuery({
        queryKey: ["admin", "recruiter-review-queue", "pending_review"],
        queryFn: () => getRecruiterReviewQueue(accessToken, "pending_review"),
        enabled: Boolean(accessToken),
    });
    const reviewMutation = useMutation({
        mutationFn: async ({ organizationId, recruiterStatus, }) => reviewRecruiterOrganization(accessToken, organizationId, {
            recruiterStatus,
            note: notesByOrganizationId[organizationId]?.trim() || undefined,
        }),
        onSuccess: async (_data, variables) => {
            setNotesByOrganizationId((currentState) => ({
                ...currentState,
                [variables.organizationId]: "",
            }));
            await queryClient.invalidateQueries({
                queryKey: ["admin", "recruiter-review-queue"],
            });
        },
    });
    async function handleSignOut() {
        setIsSigningOut(true);
        try {
            await auth.signOut();
            await navigate({ to: "/auth", search: { role: "recruiter", mode: "login" } });
        }
        finally {
            setIsSigningOut(false);
        }
    }
    return (_jsx("main", { className: "min-h-screen bg-[#11161b] px-6 py-10 text-white sm:px-10 lg:px-16 lg:py-16", children: _jsxs("div", { className: "mx-auto max-w-6xl space-y-8", children: [_jsxs("section", { className: "flex flex-col gap-4 rounded-[4px] border border-[#24323d] bg-[#152028] p-8 shadow-[0_30px_60px_rgba(0,0,0,0.25)] lg:flex-row lg:items-end lg:justify-between", children: [_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#d6ab54]", children: "Admin queue" }), _jsx("h1", { className: "font-display text-4xl tracking-[-0.03em] text-white sm:text-5xl", children: "Review recruiter organizations." }), _jsx("p", { className: "max-w-3xl text-base leading-7 text-[#9ab0bf]", children: "This queue shows recruiter organizations waiting for approval before dashboard access, candidate discovery, and publishing are enabled." })] }), _jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#d6ab54] px-6 text-[#11161b] hover:bg-[#c19846]", children: _jsx(Link, { to: "/", children: "View resources" }) }), _jsx(Button, { className: "rounded-[4px] border border-[#314656] bg-transparent px-6 text-white hover:bg-[#1d2b36]", disabled: isSigningOut, onClick: handleSignOut, type: "button", variant: "outline", children: isSigningOut ? "Signing out..." : "Sign out" })] })] }), queueQuery.isLoading ? (_jsx(QueueStatusCard, { description: "Loading organizations that are waiting for recruiter approval.", title: "Loading review queue..." })) : null, queueQuery.isError ? (_jsx(QueueStatusCard, { description: queueQuery.error instanceof Error ? queueQuery.error.message : "Failed to load the review queue.", tone: "error", title: "The review queue could not be loaded." })) : null, queueQuery.data && queueQuery.data.organizations.length === 0 ? (_jsx(QueueStatusCard, { description: "There are no recruiter organizations waiting for review right now.", title: "The pending-review queue is empty." })) : null, queueQuery.data && queueQuery.data.organizations.length > 0 ? (_jsx("div", { className: "grid gap-5", children: queueQuery.data.organizations.map((organization) => {
                        const note = notesByOrganizationId[organization.id] ?? "";
                        const isMutatingOrganization = reviewMutation.isPending && reviewMutation.variables?.organizationId === organization.id;
                        const reviewMutationError = reviewMutation.isError && reviewMutation.variables?.organizationId === organization.id
                            ? reviewMutation.error
                            : null;
                        return (_jsx(Card, { className: "rounded-[4px] border-[#24323d] bg-[#152028] text-white shadow-[0_30px_60px_rgba(0,0,0,0.18)]", children: _jsxs(CardContent, { className: "grid gap-8 p-6 lg:grid-cols-[1.1fr_0.9fr]", children: [_jsxs("section", { className: "space-y-5", children: [_jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsx("h2", { className: "font-display text-3xl tracking-[-0.03em] text-white", children: organization.name }), _jsx("span", { className: "rounded-full border border-[#314656] bg-[#0f171d] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#d6ab54]", children: organization.recruiterStatus.replace("_", " ") })] }), _jsxs("p", { className: "text-sm leading-6 text-[#9ab0bf]", children: ["Created ", formatTimestamp(organization.createdAt), ". ", organization.memberCount, " recruiter", organization.memberCount === 1 ? "" : "s", " attached."] })] }), _jsxs("dl", { className: "grid gap-4 sm:grid-cols-2", children: [_jsx(InfoBlock, { label: "Primary contact", value: formatContactName(organization) }), _jsx(InfoBlock, { label: "Contact role", value: organization.primaryContact?.membershipRole ?? "No role assigned" }), _jsx(InfoBlock, { label: "Latest review", value: organization.latestReview
                                                            ? `${organization.latestReview.toStatus.replace("_", " ")} on ${formatTimestamp(organization.latestReview.createdAt)}`
                                                            : "No review history yet" }), _jsx(InfoBlock, { label: "Latest note", value: organization.latestReview?.note?.trim() || "No admin note recorded" })] })] }), _jsxs("section", { className: "space-y-4 rounded-[4px] border border-[#24323d] bg-[#0f171d] p-5", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#6b7d89]", children: "Review action" }), _jsx("p", { className: "text-sm leading-6 text-[#9ab0bf]", children: "Add a note if you need to leave context for the recruiter before approving or rejecting." })] }), _jsxs("label", { className: "block space-y-2", children: [_jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#9ab0bf]", children: "Admin note" }), _jsx("textarea", { className: "min-h-28 w-full rounded-[4px] border border-[#314656] bg-[#152028] px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-[#6b7d89] focus:border-[#d6ab54] focus:ring-2 focus:ring-[#d6ab54]/20", onChange: (event) => setNotesByOrganizationId((currentState) => ({
                                                            ...currentState,
                                                            [organization.id]: event.target.value,
                                                        })), placeholder: "Optional context for the recruiter or internal audit trail.", value: note })] }), reviewMutationError ? (_jsx("p", { className: "rounded-[4px] border border-[#5b2722] bg-[#2b1715] px-4 py-3 text-sm text-[#f4b5aa]", children: reviewMutationError instanceof Error ? reviewMutationError.message : "The review action failed." })) : null, _jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx(Button, { className: "bg-[#d6ab54] text-[#11161b] hover:bg-[#c19846]", disabled: isMutatingOrganization, onClick: () => reviewMutation.mutate({
                                                            organizationId: organization.id,
                                                            recruiterStatus: "approved",
                                                        }), type: "button", children: isMutatingOrganization ? "Saving..." : "Approve" }), _jsx(Button, { className: "border border-[#5b2722] bg-transparent text-[#f4b5aa] hover:bg-[#2b1715]", disabled: isMutatingOrganization, onClick: () => reviewMutation.mutate({
                                                            organizationId: organization.id,
                                                            recruiterStatus: "rejected",
                                                        }), type: "button", variant: "outline", children: "Reject" })] })] })] }) }, organization.id));
                    }) })) : null] }) }));
}
function InfoBlock({ label, value }) {
    return (_jsxs("div", { className: "rounded-[4px] border border-[#24323d] bg-[#0f171d] px-4 py-3", children: [_jsx("dt", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#6b7d89]", children: label }), _jsx("dd", { className: "mt-1 text-sm leading-6 text-[#d6e3eb]", children: value })] }));
}
function QueueStatusCard({ description, title, tone = "default", }) {
    return (_jsx(Card, { className: tone === "error"
            ? "rounded-[4px] border-[#5b2722] bg-[#2b1715] text-white"
            : "rounded-[4px] border-[#24323d] bg-[#152028] text-white", children: _jsxs(CardContent, { className: "space-y-3 p-6", children: [_jsx("h2", { className: "font-display text-3xl tracking-[-0.03em] text-white", children: title }), _jsx("p", { className: tone === "error" ? "text-sm leading-6 text-[#f4b5aa]" : "text-sm leading-6 text-[#9ab0bf]", children: description })] }) }));
}
