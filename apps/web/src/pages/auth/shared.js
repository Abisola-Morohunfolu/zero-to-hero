import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  CircleCheck,
  Lightbulb,
  LockKeyhole,
  UserRound
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
function isProvisionableRole(value) {
  return value === "candidate" || value === "recruiter";
}
function getProvisioningRole(userMetadata, fallbackRole) {
  return isProvisionableRole(userMetadata?.intended_role) ? userMetadata.intended_role : fallbackRole;
}
function getRoleCopy(role, mode) {
  const isCandidate = role === "candidate";
  const isSignup = mode === "signup";
  return {
    isCandidate,
    isSignup,
    headline: isSignup ? "Get started" : "Welcome back",
    supportingCopy: isSignup ? "Join our professional ecosystem today." : "Pick up your career-readiness workflow where you left off.",
    ctaLabel: isSignup ? `Create ${role} account` : `Log in as ${role}`,
    proTip: isCandidate ? "Complete your profile after signing up to increase visibility by 3x." : "Complete your company profile after signing up to improve matching quality."
  };
}
function ToggleLink({
  children,
  isActive,
  search
}) {
  return /* @__PURE__ */ jsx(
    Link,
    {
      className: cn(
        "inline-flex h-full items-center justify-center rounded-[4px] px-4 py-[9px] text-[15px] font-medium transition-colors",
        isActive ? "border border-[#e8e2d7] bg-white text-[#00060d] shadow-[0_1px_1px_rgba(0,0,0,0.05)]" : "text-[#43474b]"
      ),
      search,
      to: "/auth",
      children
    }
  );
}
function Field({
  children,
  error,
  hint,
  label
}) {
  return /* @__PURE__ */ jsxs("label", { className: "block space-y-1.5", children: [
    /* @__PURE__ */ jsx("span", { className: "block text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#43474b]", children: label }),
    children,
    error ? /* @__PURE__ */ jsx("span", { className: "block text-[11px] leading-[1.5] text-[#8a3b2e]", children: error }) : null,
    !error && hint ? /* @__PURE__ */ jsx("span", { className: "block text-[11px] leading-[1.5] text-[#43474b]", children: hint }) : null
  ] });
}
function AuthMessages({
  activeErrorMessage,
  authOutcome
}) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    activeErrorMessage ? /* @__PURE__ */ jsx("p", { className: "rounded-[4px] border border-[#e7c9c0] bg-[#fff1ed] px-4 py-3 text-sm text-[#8a3b2e]", children: activeErrorMessage }) : null,
    authOutcome?.kind === "email_confirmation" ? /* @__PURE__ */ jsxs("div", { className: "rounded-[4px] border border-[#d4dbc9] bg-[#f3f7ea] px-4 py-3 text-sm text-[#2f5d34]", children: [
      "Check ",
      authOutcome.email,
      " for a verification link, then log in to complete account setup."
    ] }) : null,
    authOutcome?.kind === "provisioned" ? /* @__PURE__ */ jsxs("div", { className: "rounded-[4px] border border-[#d4dbc9] bg-[#f3f7ea] px-4 py-3 text-sm text-[#2f5d34]", children: [
      "Signed in as ",
      authOutcome.data.user.platformRole ?? "user",
      ". Next step:",
      " ",
      authOutcome.data.provisioning.nextStep,
      "."
    ] }) : null
  ] });
}
function AuthShell({
  role,
  mode,
  headline,
  supportingCopy,
  proTip,
  children
}) {
  const isCandidate = role === "candidate";
  const isSignup = mode === "signup";
  return /* @__PURE__ */ jsx("main", { className: "min-h-screen bg-[#242120]", children: /* @__PURE__ */ jsxs("div", { className: "grid min-h-screen lg:grid-cols-2", children: [
    /* @__PURE__ */ jsxs("section", { className: "relative overflow-hidden bg-[#0c1318] text-white", children: [
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(24,44,54,0.55),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(178,124,23,0.1),transparent_28%)]" }),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-[linear-gradient(60deg,rgba(0,6,13,1)_0%,rgba(0,6,13,0.92)_35%,rgba(0,6,13,0.68)_100%)]" }),
      /* @__PURE__ */ jsxs("div", { className: "relative flex min-h-[22rem] h-full flex-col justify-between px-6 py-10 sm:px-10 lg:px-16 lg:py-16", children: [
        /* @__PURE__ */ jsx(Link, { className: "font-display text-[2rem] leading-none tracking-[-0.04em] text-white", to: "/", children: "Zero to Hero" }),
        /* @__PURE__ */ jsxs("div", { className: "max-w-[28rem] space-y-6 lg:space-y-8", children: [
          /* @__PURE__ */ jsx("h1", { className: "font-display text-[3rem] leading-[1.1] tracking-[-0.03em] text-white sm:text-[4.75rem]", children: "Empowering global talent to thrive." }),
          /* @__PURE__ */ jsx("p", { className: "max-w-[22rem] text-lg leading-[1.8] text-[#7b8892]", children: "Join the career-readiness platform for international talent. Your journey from potential to professional starts here." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 text-sm text-[#7b8892]", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex -space-x-2", children: [
            /* @__PURE__ */ jsx("span", { className: "size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" }),
            /* @__PURE__ */ jsx("span", { className: "size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" }),
            /* @__PURE__ */ jsx("span", { className: "size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" })
          ] }),
          /* @__PURE__ */ jsx("p", { children: "Trusted by 10,000+ candidates globally" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "relative overflow-hidden bg-[#fff8ef] px-6 py-10 sm:px-10 lg:px-16 lg:py-16", children: [
      /* @__PURE__ */ jsxs("div", { className: "mx-auto flex w-full max-w-[30rem] flex-col gap-10 lg:pt-8", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-1 text-center", children: [
          /* @__PURE__ */ jsx("h2", { className: "font-display text-[2.5rem] leading-[1.2] tracking-[-0.02em] text-[#00060d]", children: headline }),
          /* @__PURE__ */ jsx("p", { className: "text-base leading-6 text-[#43474b]", children: supportingCopy })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 rounded-[4px] border border-[#e8e2d7] bg-[#f4ede2] p-[5px]", children: [
            /* @__PURE__ */ jsx(ToggleLink, { isActive: isSignup, search: { role, mode: "signup" }, children: "Create account" }),
            /* @__PURE__ */ jsx(ToggleLink, { isActive: !isSignup, search: { role, mode: "login" }, children: "Log in" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid gap-2 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsxs(
              Link,
              {
                className: cn(
                  "inline-flex h-[60px] items-center justify-center gap-2 rounded-[2px] border px-6 text-base transition-colors",
                  isCandidate ? "border-2 border-[#00060d] bg-white text-[#00060d]" : "border border-[#e8e2d7] bg-[#faf3e8] text-[#43474b]"
                ),
                search: { role: "candidate", mode },
                to: "/auth",
                children: [
                  /* @__PURE__ */ jsx(UserRound, { className: "size-4" }),
                  "Candidate"
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              Link,
              {
                className: cn(
                  "inline-flex h-[60px] items-center justify-center gap-2 rounded-[2px] border px-6 text-base transition-colors",
                  !isCandidate ? "border-2 border-[#00060d] bg-white text-[#00060d]" : "border border-[#e8e2d7] bg-[#faf3e8] text-[#43474b]"
                ),
                search: { role: "recruiter", mode },
                to: "/auth",
                children: [
                  /* @__PURE__ */ jsx(BriefcaseBusiness, { className: "size-4" }),
                  "Recruiter"
                ]
              }
            )
          ] })
        ] }),
        children,
        /* @__PURE__ */ jsxs("div", { className: "space-y-4 pt-2 text-center", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-center gap-4 text-sm text-[#24686c]", children: [
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
              /* @__PURE__ */ jsx(CircleCheck, { className: "size-4" }),
              "Free to join"
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "inline-flex items-center gap-1", children: [
              /* @__PURE__ */ jsx(LockKeyhole, { className: "size-4" }),
              "No CV required"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "mx-auto max-w-[26rem] text-sm leading-[1.625] text-[#43474b]", children: [
            'By clicking "',
            isSignup ? "Create account" : "Log in",
            '" you agree to our',
            " ",
            /* @__PURE__ */ jsx("a", { className: "font-medium text-[#00060d] underline", href: "#terms", children: "Terms of Service" }),
            " ",
            "and",
            " ",
            /* @__PURE__ */ jsx("a", { className: "font-medium text-[#00060d] underline", href: "#privacy", children: "Privacy Policy" }),
            "."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mt-8 lg:absolute lg:bottom-6 lg:right-6 lg:mt-0", children: /* @__PURE__ */ jsx(Card, { className: "max-w-[320px] rounded-none border-[rgba(178,124,23,0.2)] bg-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]", children: /* @__PURE__ */ jsxs(CardContent, { className: "flex items-start gap-4 p-4", children: [
        /* @__PURE__ */ jsx(Lightbulb, { className: "mt-0.5 size-5 text-[#b27c17]" }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-base text-[#00060d]", children: "Pro Tip" }),
          /* @__PURE__ */ jsx("p", { className: "text-sm leading-[1.5] text-[#43474b]", children: proTip })
        ] })
      ] }) }) })
    ] })
  ] }) });
}
function SocialButtons() {
  return /* @__PURE__ */ jsxs("div", { className: "grid gap-2 sm:grid-cols-2", children: [
    /* @__PURE__ */ jsxs(
      Button,
      {
        className: "h-[42px] rounded-none border border-[#e8e2d7] bg-white text-base font-normal text-[#1e1b15] hover:bg-[#faf7f2]",
        disabled: true,
        type: "button",
        variant: "outline",
        children: [
          /* @__PURE__ */ jsx("span", { className: "inline-flex size-5 items-center justify-center rounded-full bg-[conic-gradient(from_180deg,#34a853_0_25%,#fbbc05_25%_50%,#ea4335_50%_75%,#4285f4_75%_100%)] text-[10px] font-semibold text-white", children: "G" }),
          "Google soon"
        ]
      }
    ),
    /* @__PURE__ */ jsxs(
      Button,
      {
        className: "h-[42px] rounded-none border border-[#e8e2d7] bg-white text-base font-normal text-[#1e1b15] hover:bg-[#faf7f2]",
        disabled: true,
        type: "button",
        variant: "outline",
        children: [
          /* @__PURE__ */ jsx("span", { className: "inline-flex size-5 items-center justify-center rounded-[4px] bg-[#0a66c2] text-[10px] font-bold text-white", children: "in" }),
          "LinkedIn soon"
        ]
      }
    )
  ] });
}
function EmailDivider() {
  return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
    /* @__PURE__ */ jsx("div", { className: "h-px flex-1 bg-[#e8e2d7]" }),
    /* @__PURE__ */ jsx("span", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#43474b]", children: "Or email" }),
    /* @__PURE__ */ jsx("div", { className: "h-px flex-1 bg-[#e8e2d7]" })
  ] });
}
export {
  AuthMessages,
  AuthShell,
  EmailDivider,
  Field,
  SocialButtons,
  getProvisioningRole,
  getRoleCopy,
  isProvisionableRole
};
