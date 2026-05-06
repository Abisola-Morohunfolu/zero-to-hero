import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  FileText,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";

import type { CandidateAssetType, CandidateProfileAsset } from "@/api/candidate";
import { useCandidateProfileQuery } from "@/api/candidate/hooks";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { AUTH_APP_ROUTES, getRouteFromAppUser } from "@/lib/auth-routing";

import {
  formatCareerStage,
  formatVerificationStatus,
  formatVisibility,
  formatWorkAuthorizationStatus,
  getMissingProfileSignals,
} from "./shared";
import { CandidateWorkspaceShell, EmptyState, InsightRow, ProgressRail } from "./ui";

export function CandidateDashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const profileQuery = useCandidateProfileQuery(auth.accessToken);
  const profile = profileQuery.data?.candidateProfile ?? null;
  const candidateAssets = profileQuery.data?.candidateAssets ?? [];
  const activeCv = getActiveAsset(candidateAssets, "cv");
  const activeIntroVideo = getActiveAsset(candidateAssets, "intro_video");

  useEffect(() => {
    const destination = auth.appUser ? getRouteFromAppUser(auth.appUser) : null;

    if (destination === AUTH_APP_ROUTES.candidateOnboarding) {
      void navigate({ to: destination });
    }
  }, [auth.appUser, navigate]);

  const missingSignals = profile ? getMissingProfileSignals(profile) : [];
  const nextActions =
    profile === null
      ? []
      : [
          ...missingSignals.map((item) => `Add ${item.toLowerCase()} to complete the recruiter-facing summary.`),
          ...(activeCv ? [] : ["Upload a CV when you want recruiters to review the full work history behind the profile."]),
          ...(activeIntroVideo ? [] : ["Add an optional intro video to give recruiters context beyond the written summary."]),
          ...(profile.visibility === "private" ? ["Switch visibility to recruiters only when you want the profile to be discoverable."] : []),
          ...(!profile.isOpenToOpportunities ? ["Mark yourself open to opportunities so recruiters know outreach is welcome."] : []),
          ...(profile.verificationStatus !== "approved"
            ? [`Verification is ${formatVerificationStatus(profile.verificationStatus)}. Keep it visible as a trust signal for the demo.`]
            : []),
        ];

  return (
    <CandidateWorkspaceShell
      badge="Candidate dashboard"
      description="This is the demo handoff state: a tighter summary of readiness, visibility, and the profile story a recruiter would scan first."
      rail={<ProgressRail profile={profile} />}
      title="Your candidate dashboard is now live."
      utilityAction={
        <Button asChild className="rounded-[4px] bg-[#d6ab54] px-5 text-[#11161b] hover:bg-[#c19846]">
          <Link to={AUTH_APP_ROUTES.candidateOnboarding}>Edit profile</Link>
        </Button>
      }
    >
      {profileQuery.isLoading ? (
        <EmptyState description="We are loading the latest candidate summary and readiness signals." title="Loading dashboard" />
      ) : profileQuery.isError ? (
        <EmptyState
          description={profileQuery.error instanceof Error ? profileQuery.error.message : "The candidate dashboard could not be loaded."}
          title="Dashboard unavailable"
        />
      ) : !profile ? (
        <EmptyState
          description="The candidate profile could not be resolved from the current session."
          title="Profile not found"
        />
      ) : (
        <div className="grid gap-0 xl:grid-cols-[1.05fr_0.95fr]">
          <div className="border-b border-[#dacfbf] p-8 sm:p-10 xl:border-b-0 xl:border-r">
            <div className="space-y-8">
              <div className="space-y-3">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">Candidate summary</p>
                <div className="space-y-3">
                  <h2 className="font-display text-[2.4rem] leading-[1.05] tracking-[-0.04em] text-[#1b1814] sm:text-[3rem]">
                    {profile.headline ?? "Your headline is still the next thing to sharpen."}
                  </h2>
                  <p className="max-w-2xl text-sm leading-7 text-[#675f54]">
                    {profile.bio ??
                      "Add a concise professional summary so recruiters understand your context, strengths, and direction at a glance."}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="border border-[#dacfbf] bg-white p-5">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]">Completion</p>
                  <p className="mt-3 font-display text-5xl tracking-[-0.05em] text-[#11161b]">
                    {profile.profileCompletionPercent}%
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#675f54]">
                    The baseline profile fields needed for routing and recruiter readability.
                  </p>
                </div>

                <div className="border border-[#dacfbf] bg-[#efe4d2] p-5">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]">Readiness</p>
                  <p className="mt-3 font-display text-5xl tracking-[-0.05em] text-[#11161b]">{profile.readinessScore}%</p>
                  <p className="mt-2 text-sm leading-6 text-[#675f54]">
                    A quick confidence signal for how complete the current demo profile looks.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4 border border-[#dacfbf] bg-white p-5">
                  <InsightRow
                    detail={profile.targetRole ?? "Add the role you are actively targeting."}
                    icon={<BriefcaseBusiness className="size-4" />}
                    title="Target role"
                  />
                  <InsightRow
                    detail={profile.currentCity ?? "Add the city you are currently based in."}
                    icon={<MapPin className="size-4" />}
                    title="Current city"
                  />
                  <InsightRow
                    detail={formatWorkAuthorizationStatus(profile.workAuthorizationStatus)}
                    icon={<ShieldCheck className="size-4" />}
                    title="Work authorization"
                  />
                </div>

                <div className="space-y-4 border border-[#dacfbf] bg-white p-5">
                  <InsightRow
                    detail={formatCareerStage(profile.careerStage)}
                    icon={<Sparkles className="size-4" />}
                    title="Career stage"
                  />
                  <InsightRow
                    detail={formatVisibility(profile.visibility)}
                    icon={<Eye className="size-4" />}
                    title="Visibility"
                    tone={profile.visibility === "recruiters_only" ? "accent" : "default"}
                  />
                  <InsightRow
                    detail={profile.isOpenToOpportunities ? "Recruiter outreach welcome" : "Currently paused"}
                    icon={<Radar className="size-4" />}
                    title="Opportunity status"
                    tone={profile.isOpenToOpportunities ? "accent" : "default"}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <AssetStatusPanel asset={activeCv} assetType="cv" />
                <AssetStatusPanel asset={activeIntroVideo} assetType="intro_video" />
              </div>
            </div>
          </div>

          <aside className="bg-[#efe4d2] p-8 sm:p-10">
            <div className="space-y-8">
              <div className="space-y-2">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">Next actions</p>
                <p className="text-sm leading-7 text-[#675f54]">
                  The dashboard keeps the remaining demo gaps obvious instead of hiding them behind completed routing.
                </p>
              </div>

              <div className="space-y-1">
                {nextActions.length === 0 ? (
                  <div className="border border-[#dacfbf] bg-[#f7f1e7] px-4 py-4 text-sm leading-7 text-[#211d18]">
                    Your candidate profile and optional assets are demo-ready. The next useful expansion would be skills and experience.
                  </div>
                ) : (
                  nextActions.map((action) => (
                    <div
                      key={action}
                      className="flex gap-3 border-t border-[#dacfbf] py-4 first:border-t-0 transition-transform duration-200 hover:translate-x-1"
                    >
                      <ArrowRight className="mt-1 size-4 shrink-0 text-[#b27c17]" />
                      <p className="text-sm leading-7 text-[#211d18]">{action}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-4 border-t border-[#dacfbf] pt-6">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">Trust signals</p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm">
                    <span>Verification</span>
                    <span className="font-semibold capitalize text-[#8c7341]">
                      {formatVerificationStatus(profile.verificationStatus)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm">
                    <span>Default route</span>
                    <span className="font-semibold text-[#11161b]">Dashboard unlocked</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm">
                    <span>CV</span>
                    <span className="font-semibold text-[#11161b]">{activeCv ? "Uploaded" : "Optional"}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm">
                    <span>Intro video</span>
                    <span className="font-semibold text-[#11161b]">{activeIntroVideo ? "Uploaded" : "Optional"}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </CandidateWorkspaceShell>
  );
}

function AssetStatusPanel({
  asset,
  assetType,
}: {
  asset: CandidateProfileAsset | null;
  assetType: CandidateAssetType;
}) {
  const isCv = assetType === "cv";

  return (
    <div className="border border-[#dacfbf] bg-white p-5">
      <div className="flex items-start gap-3">
        <div className="mt-1 text-[#b27c17]">{isCv ? <FileText className="size-4" /> : <Video className="size-4" />}</div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold text-[#211d18]">{isCv ? "CV" : "Intro video"}</p>
          {asset ? (
            <>
              <p className="break-words text-sm leading-6 text-[#675f54]">{asset.originalFileName}</p>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8c7341]">
                {formatFileSize(asset.sizeBytes)}
              </p>
            </>
          ) : (
            <p className="text-sm leading-6 text-[#675f54]">
              {isCv ? "Not uploaded yet. Candidates can add it from onboarding." : "Optional and skippable."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function getActiveAsset(assets: CandidateProfileAsset[], assetType: CandidateAssetType) {
  return assets.find((asset) => asset.assetType === assetType && asset.isActive) ?? null;
}

function formatFileSize(sizeBytes: number) {
  if (sizeBytes >= 1024 * 1024) {
    return `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}
