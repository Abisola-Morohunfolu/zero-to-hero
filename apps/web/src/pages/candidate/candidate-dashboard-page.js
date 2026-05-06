import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { getCandidateProfile } from "@/api/candidate";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { AUTH_APP_ROUTES, getRouteFromAppUser } from "@/lib/auth-routing";
import {
  formatCareerStage,
  formatVerificationStatus,
  formatVisibility,
  formatWorkAuthorizationStatus,
  getMissingProfileSignals
} from "./shared";
import { CandidateWorkspaceShell, EmptyState, InsightRow, ProgressRail } from "./ui";
function CandidateDashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  useEffect(() => {
    const destination = auth.appUser ? getRouteFromAppUser(auth.appUser) : null;
    if (destination === AUTH_APP_ROUTES.candidateOnboarding) {
      void navigate({ to: destination });
    }
  }, [auth.appUser, navigate]);
  useEffect(() => {
    const accessToken = auth.accessToken;
    if (!accessToken) {
      setIsLoadingProfile(false);
      setErrorMessage("No candidate session is available.");
      return;
    }
    let isActive = true;
    async function loadProfile(activeAccessToken) {
      setIsLoadingProfile(true);
      setErrorMessage(null);
      try {
        const response = await getCandidateProfile(activeAccessToken);
        if (!isActive) {
          return;
        }
        setProfile(response.candidateProfile);
      } catch (error) {
        if (!isActive) {
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : "The candidate dashboard could not be loaded.");
      } finally {
        if (isActive) {
          setIsLoadingProfile(false);
        }
      }
    }
    void loadProfile(accessToken);
    return () => {
      isActive = false;
    };
  }, [auth.accessToken]);
  const missingSignals = profile ? getMissingProfileSignals(profile) : [];
  const nextActions = profile === null ? [] : [
    ...missingSignals.map((item) => `Add ${item.toLowerCase()} to complete the recruiter-facing summary.`),
    ...profile.visibility === "private" ? ["Switch visibility to recruiters only when you want the profile to be discoverable."] : [],
    ...!profile.isOpenToOpportunities ? ["Mark yourself open to opportunities so recruiters know outreach is welcome."] : [],
    ...profile.verificationStatus !== "approved" ? [`Verification is ${formatVerificationStatus(profile.verificationStatus)}. Keep it visible as a trust signal for the demo.`] : []
  ];
  return /* @__PURE__ */ jsx(
    CandidateWorkspaceShell,
    {
      badge: "Candidate dashboard",
      description: "This is the demo handoff state: a tighter summary of readiness, visibility, and the profile story a recruiter would scan first.",
      rail: /* @__PURE__ */ jsx(ProgressRail, { profile }),
      title: "Your candidate dashboard is now live.",
      utilityAction: /* @__PURE__ */ jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#d6ab54] px-5 text-[#11161b] hover:bg-[#c19846]", children: /* @__PURE__ */ jsx(Link, { to: AUTH_APP_ROUTES.candidateOnboarding, children: "Edit profile" }) }),
      children: isLoadingProfile ? /* @__PURE__ */ jsx(EmptyState, { description: "We are loading the latest candidate summary and readiness signals.", title: "Loading dashboard" }) : errorMessage ? /* @__PURE__ */ jsx(EmptyState, { description: errorMessage, title: "Dashboard unavailable" }) : !profile ? /* @__PURE__ */ jsx(
        EmptyState,
        {
          description: "The candidate profile could not be resolved from the current session.",
          title: "Profile not found"
        }
      ) : /* @__PURE__ */ jsxs("div", { className: "grid gap-0 xl:grid-cols-[1.05fr_0.95fr]", children: [
        /* @__PURE__ */ jsx("div", { className: "border-b border-[#dacfbf] p-8 sm:p-10 xl:border-b-0 xl:border-r", children: /* @__PURE__ */ jsxs("div", { className: "space-y-8", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Candidate summary" }),
            /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
              /* @__PURE__ */ jsx("h2", { className: "font-display text-[2.4rem] leading-[1.05] tracking-[-0.04em] text-[#1b1814] sm:text-[3rem]", children: profile.headline ?? "Your headline is still the next thing to sharpen." }),
              /* @__PURE__ */ jsx("p", { className: "max-w-2xl text-sm leading-7 text-[#675f54]", children: profile.bio ?? "Add a concise professional summary so recruiters understand your context, strengths, and direction at a glance." })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "border border-[#dacfbf] bg-white p-5", children: [
              /* @__PURE__ */ jsx("p", { className: "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]", children: "Completion" }),
              /* @__PURE__ */ jsxs("p", { className: "mt-3 font-display text-5xl tracking-[-0.05em] text-[#11161b]", children: [
                profile.profileCompletionPercent,
                "%"
              ] }),
              /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-6 text-[#675f54]", children: "The baseline profile fields needed for routing and recruiter readability." })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "border border-[#dacfbf] bg-[#efe4d2] p-5", children: [
              /* @__PURE__ */ jsx("p", { className: "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]", children: "Readiness" }),
              /* @__PURE__ */ jsxs("p", { className: "mt-3 font-display text-5xl tracking-[-0.05em] text-[#11161b]", children: [
                profile.readinessScore,
                "%"
              ] }),
              /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm leading-6 text-[#675f54]", children: "A quick confidence signal for how complete the current demo profile looks." })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid gap-4 md:grid-cols-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "space-y-4 border border-[#dacfbf] bg-white p-5", children: [
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: profile.targetRole ?? "Add the role you are actively targeting.",
                  icon: /* @__PURE__ */ jsx(BriefcaseBusiness, { className: "size-4" }),
                  title: "Target role"
                }
              ),
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: profile.currentCity ?? "Add the city you are currently based in.",
                  icon: /* @__PURE__ */ jsx(MapPin, { className: "size-4" }),
                  title: "Current city"
                }
              ),
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: formatWorkAuthorizationStatus(profile.workAuthorizationStatus),
                  icon: /* @__PURE__ */ jsx(ShieldCheck, { className: "size-4" }),
                  title: "Work authorization"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "space-y-4 border border-[#dacfbf] bg-white p-5", children: [
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: formatCareerStage(profile.careerStage),
                  icon: /* @__PURE__ */ jsx(Sparkles, { className: "size-4" }),
                  title: "Career stage"
                }
              ),
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: formatVisibility(profile.visibility),
                  icon: /* @__PURE__ */ jsx(Eye, { className: "size-4" }),
                  title: "Visibility",
                  tone: profile.visibility === "recruiters_only" ? "accent" : "default"
                }
              ),
              /* @__PURE__ */ jsx(
                InsightRow,
                {
                  detail: profile.isOpenToOpportunities ? "Recruiter outreach welcome" : "Currently paused",
                  icon: /* @__PURE__ */ jsx(Radar, { className: "size-4" }),
                  title: "Opportunity status",
                  tone: profile.isOpenToOpportunities ? "accent" : "default"
                }
              )
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ jsx("aside", { className: "bg-[#efe4d2] p-8 sm:p-10", children: /* @__PURE__ */ jsxs("div", { className: "space-y-8", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Next actions" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: "The dashboard keeps the remaining demo gaps obvious instead of hiding them behind completed routing." })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-1", children: nextActions.length === 0 ? /* @__PURE__ */ jsx("div", { className: "border border-[#dacfbf] bg-[#f7f1e7] px-4 py-4 text-sm leading-7 text-[#211d18]", children: "Your candidate profile is demo-ready. The next useful expansion would be skills, experience, and a CV upload." }) : nextActions.map((action) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "flex gap-3 border-t border-[#dacfbf] py-4 first:border-t-0 transition-transform duration-200 hover:translate-x-1",
              children: [
                /* @__PURE__ */ jsx(ArrowRight, { className: "mt-1 size-4 shrink-0 text-[#b27c17]" }),
                /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#211d18]", children: action })
              ]
            },
            action
          )) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-4 border-t border-[#dacfbf] pt-6", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Trust signals" }),
            /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm", children: [
                /* @__PURE__ */ jsx("span", { children: "Verification" }),
                /* @__PURE__ */ jsx("span", { className: "font-semibold capitalize text-[#8c7341]", children: formatVerificationStatus(profile.verificationStatus) })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-4 border border-[#dacfbf] bg-[#f7f1e7] px-4 py-3 text-sm", children: [
                /* @__PURE__ */ jsx("span", { children: "Default route" }),
                /* @__PURE__ */ jsx("span", { className: "font-semibold text-[#11161b]", children: "Dashboard unlocked" })
              ] })
            ] })
          ] })
        ] }) })
      ] })
    }
  );
}
export {
  CandidateDashboardPage
};
