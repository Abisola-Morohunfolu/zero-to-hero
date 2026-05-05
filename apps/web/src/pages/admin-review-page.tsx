import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import {
  getRecruiterReviewQueue,
  reviewRecruiterOrganization,
  type RecruiterReviewQueueResponse,
  type RecruiterStatus,
} from "@/api/admin";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const REVIEW_STATUS_OPTIONS: RecruiterStatus[] = ["pending_review", "approved", "rejected"];

function formatContactName(organization: RecruiterReviewQueueResponse["organizations"][number]) {
  const primaryContact = organization.primaryContact;

  if (!primaryContact) {
    return "No recruiter contact attached";
  }

  const fullName = [primaryContact.firstName, primaryContact.lastName].filter(Boolean).join(" ").trim();
  return fullName || "Unnamed recruiter contact";
}

function formatTimestamp(value: string | null) {
  if (!value) {
    return "No review history";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatRecruiterStatus(value: RecruiterStatus) {
  return value.replace("_", " ");
}

function getQueueDescription(recruiterStatus: RecruiterStatus) {
  switch (recruiterStatus) {
    case "approved":
      return "This view shows recruiter organizations that are already approved for dashboard access and live recruiting actions.";
    case "rejected":
      return "This view shows recruiter organizations that were rejected and may need another review pass after changes.";
    case "pending_review":
    default:
      return "This view shows recruiter organizations waiting for approval before dashboard access, candidate discovery, and publishing are enabled.";
  }
}

export function AdminRecruiterReviewPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeStatusFilter, setActiveStatusFilter] = useState<RecruiterStatus>("pending_review");
  const [notesByOrganizationId, setNotesByOrganizationId] = useState<Record<number, string>>({});
  const [isSigningOut, setIsSigningOut] = useState(false);
  const accessToken = auth.accessToken;
  const queueQuery = useQuery({
    queryKey: ["admin", "recruiter-review-queue", activeStatusFilter],
    queryFn: () => getRecruiterReviewQueue(accessToken!, activeStatusFilter),
    enabled: Boolean(accessToken),
  });
  const reviewMutation = useMutation({
    mutationFn: async ({
      organizationId,
      recruiterStatus,
    }: {
      organizationId: number;
      recruiterStatus: RecruiterStatus;
    }) =>
      reviewRecruiterOrganization(accessToken!, organizationId, {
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
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#11161b] px-6 py-10 text-white sm:px-10 lg:px-16 lg:py-16">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="flex flex-col gap-4 rounded-[4px] border border-[#24323d] bg-[#152028] p-8 shadow-[0_30px_60px_rgba(0,0,0,0.25)] lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#d6ab54]">
              Admin queue
            </p>
            <h1 className="font-display text-4xl tracking-[-0.03em] text-white sm:text-5xl">
              Review recruiter organizations.
            </h1>
            <p className="max-w-3xl text-base leading-7 text-[#9ab0bf]">
              {getQueueDescription(activeStatusFilter)}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild className="rounded-[4px] bg-[#d6ab54] px-6 text-[#11161b] hover:bg-[#c19846]">
              <Link to="/">View resources</Link>
            </Button>
            <Button
              className="rounded-[4px] border border-[#314656] bg-transparent px-6 text-white hover:bg-[#1d2b36]"
              disabled={isSigningOut}
              onClick={handleSignOut}
              type="button"
              variant="outline"
            >
              {isSigningOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </section>

        <section className="flex flex-wrap gap-3">
          {REVIEW_STATUS_OPTIONS.map((statusOption) => (
            <Button
              className={
                activeStatusFilter === statusOption
                  ? "border border-[#d6ab54] bg-[#d6ab54] text-[#11161b] hover:bg-[#c19846]"
                  : "border border-[#314656] bg-[#152028] text-[#d6e3eb] hover:bg-[#1d2b36]"
              }
              key={statusOption}
              onClick={() => {
                setActiveStatusFilter(statusOption);
              }}
              type="button"
              variant="outline"
            >
              {formatRecruiterStatus(statusOption)}
            </Button>
          ))}
        </section>

        {queueQuery.isLoading ? (
          <QueueStatusCard
            description={`Loading recruiter organizations with status ${formatRecruiterStatus(activeStatusFilter)}.`}
            title="Loading review queue..."
          />
        ) : null}

        {queueQuery.isError ? (
          <QueueStatusCard
            description={queueQuery.error instanceof Error ? queueQuery.error.message : "Failed to load the review queue."}
            tone="error"
            title="The review queue could not be loaded."
          />
        ) : null}

        {queueQuery.data && queueQuery.data.organizations.length === 0 ? (
          <QueueStatusCard
            description={`There are no recruiter organizations with status ${formatRecruiterStatus(activeStatusFilter)} right now.`}
            title={`The ${formatRecruiterStatus(activeStatusFilter)} queue is empty.`}
          />
        ) : null}

        {queueQuery.data && queueQuery.data.organizations.length > 0 ? (
          <div className="grid gap-5">
            {queueQuery.data.organizations.map((organization) => {
              const note = notesByOrganizationId[organization.id] ?? "";
              const isMutatingOrganization =
                reviewMutation.isPending && reviewMutation.variables?.organizationId === organization.id;
              const reviewMutationError =
                reviewMutation.isError && reviewMutation.variables?.organizationId === organization.id
                  ? reviewMutation.error
                  : null;

              return (
                <Card
                  className="rounded-[4px] border-[#24323d] bg-[#152028] text-white shadow-[0_30px_60px_rgba(0,0,0,0.18)]"
                  key={organization.id}
                >
                  <CardContent className="grid gap-8 p-6 lg:grid-cols-[1.1fr_0.9fr]">
                    <section className="space-y-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="font-display text-3xl tracking-[-0.03em] text-white">
                            {organization.name}
                          </h2>
                          <span className="rounded-full border border-[#314656] bg-[#0f171d] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#d6ab54]">
                            {formatRecruiterStatus(organization.recruiterStatus)}
                          </span>
                        </div>
                        <p className="text-sm leading-6 text-[#9ab0bf]">
                          Created {formatTimestamp(organization.createdAt)}. {organization.memberCount} recruiter
                          {organization.memberCount === 1 ? "" : "s"} attached.
                        </p>
                      </div>

                      <dl className="grid gap-4 sm:grid-cols-2">
                        <InfoBlock label="Primary contact" value={formatContactName(organization)} />
                        <InfoBlock
                          label="Contact role"
                          value={organization.primaryContact?.membershipRole ?? "No role assigned"}
                        />
                        <InfoBlock
                          label="Latest review"
                          value={
                            organization.latestReview
                              ? `${formatRecruiterStatus(organization.latestReview.toStatus)} on ${formatTimestamp(
                                  organization.latestReview.createdAt,
                                )}`
                              : "No review history yet"
                          }
                        />
                        <InfoBlock
                          label="Latest note"
                          value={organization.latestReview?.note?.trim() || "No admin note recorded"}
                        />
                      </dl>
                    </section>

                    <section className="space-y-4 rounded-[4px] border border-[#24323d] bg-[#0f171d] p-5">
                      <div className="space-y-1">
                        <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#6b7d89]">
                          Review action
                        </p>
                        <p className="text-sm leading-6 text-[#9ab0bf]">
                          Add a note if you need to leave context for the recruiter before changing review status.
                        </p>
                      </div>

                      <label className="block space-y-2">
                        <span className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#9ab0bf]">
                          Admin note
                        </span>
                        <textarea
                          className="min-h-28 w-full rounded-[4px] border border-[#314656] bg-[#152028] px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-[#6b7d89] focus:border-[#d6ab54] focus:ring-2 focus:ring-[#d6ab54]/20"
                          onChange={(event) =>
                            setNotesByOrganizationId((currentState) => ({
                              ...currentState,
                              [organization.id]: event.target.value,
                            }))
                          }
                          placeholder="Optional context for the recruiter or internal audit trail."
                          value={note}
                        />
                      </label>

                      {reviewMutationError ? (
                        <p className="rounded-[4px] border border-[#5b2722] bg-[#2b1715] px-4 py-3 text-sm text-[#f4b5aa]">
                          {reviewMutationError instanceof Error ? reviewMutationError.message : "The review action failed."}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-3">
                        {organization.recruiterStatus !== "approved" ? (
                          <Button
                            className="bg-[#d6ab54] text-[#11161b] hover:bg-[#c19846]"
                            disabled={isMutatingOrganization}
                            onClick={() =>
                              reviewMutation.mutate({
                                organizationId: organization.id,
                                recruiterStatus: "approved",
                              })
                            }
                            type="button"
                          >
                            {isMutatingOrganization ? "Saving..." : "Approve"}
                          </Button>
                        ) : null}
                        {organization.recruiterStatus !== "rejected" ? (
                          <Button
                            className="border border-[#5b2722] bg-transparent text-[#f4b5aa] hover:bg-[#2b1715]"
                            disabled={isMutatingOrganization}
                            onClick={() =>
                              reviewMutation.mutate({
                                organizationId: organization.id,
                                recruiterStatus: "rejected",
                              })
                            }
                            type="button"
                            variant="outline"
                          >
                            Reject
                          </Button>
                        ) : null}
                        {organization.recruiterStatus !== "pending_review" ? (
                          <Button
                            className="border border-[#314656] bg-transparent text-[#d6e3eb] hover:bg-[#1d2b36]"
                            disabled={isMutatingOrganization}
                            onClick={() =>
                              reviewMutation.mutate({
                                organizationId: organization.id,
                                recruiterStatus: "pending_review",
                              })
                            }
                            type="button"
                            variant="outline"
                          >
                            Move back to review
                          </Button>
                        ) : null}
                      </div>
                    </section>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null}
      </div>
    </main>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[4px] border border-[#24323d] bg-[#0f171d] px-4 py-3">
      <dt className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#6b7d89]">{label}</dt>
      <dd className="mt-1 text-sm leading-6 text-[#d6e3eb]">{value}</dd>
    </div>
  );
}

function QueueStatusCard({
  description,
  title,
  tone = "default",
}: {
  description: string;
  title: string;
  tone?: "default" | "error";
}) {
  return (
    <Card
      className={
        tone === "error"
          ? "rounded-[4px] border-[#5b2722] bg-[#2b1715] text-white"
          : "rounded-[4px] border-[#24323d] bg-[#152028] text-white"
      }
    >
      <CardContent className="space-y-3 p-6">
        <h2 className="font-display text-3xl tracking-[-0.03em] text-white">{title}</h2>
        <p className={tone === "error" ? "text-sm leading-6 text-[#f4b5aa]" : "text-sm leading-6 text-[#9ab0bf]"}>
          {description}
        </p>
      </CardContent>
    </Card>
  );
}
