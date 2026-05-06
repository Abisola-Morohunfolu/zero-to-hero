import { jsx, jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatVerificationStatus, formatVisibility } from "./shared";
function CandidateWorkspaceShell({
  badge,
  title,
  description,
  rail,
  utilityAction,
  children
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await auth.signOut();
      await navigate({ to: "/auth", search: { role: "candidate", mode: "login" } });
    } finally {
      setIsSigningOut(false);
    }
  }
  return /* @__PURE__ */ jsx("main", { className: "min-h-screen bg-[#0f171d] text-white", children: /* @__PURE__ */ jsxs("div", { className: "mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 py-6 sm:px-8 lg:px-10", children: [
    /* @__PURE__ */ jsxs("header", { className: "flex flex-wrap items-center justify-between gap-4 border-b border-[#22313a] pb-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx(Link, { className: "font-display text-[2rem] leading-none tracking-[-0.04em] text-white", to: "/", children: "Zero to Hero" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.18em] text-[#d6ab54]", children: badge })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [
        utilityAction,
        /* @__PURE__ */ jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#152028] px-5 text-white hover:bg-[#1a2730]", children: /* @__PURE__ */ jsx(Link, { to: "/resources", children: "Resources" }) }),
        /* @__PURE__ */ jsx(
          Button,
          {
            className: "rounded-[4px] border border-[#2f4655] bg-transparent px-5 text-white hover:bg-[#16232c]",
            disabled: isSigningOut,
            onClick: handleSignOut,
            type: "button",
            variant: "outline",
            children: isSigningOut ? "Signing out..." : "Sign out"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid flex-1 gap-6 py-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:gap-8", children: [
      /* @__PURE__ */ jsx("aside", { className: "lg:sticky lg:top-6 lg:h-fit", children: /* @__PURE__ */ jsxs("div", { className: "space-y-5 border border-[#24323d] bg-[#152028] p-6 transition-transform duration-200 hover:-translate-y-0.5", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx("h1", { className: "font-display text-[2.2rem] leading-[1.05] tracking-[-0.04em] text-white sm:text-[2.65rem]", children: title }),
          /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#99adb9]", children: description })
        ] }),
        rail
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "border border-[#24323d] bg-[#f7f1e7] text-[#1b1814]", children })
    ] })
  ] }) });
}
function RailMetric({ label, value, tone = "default" }) {
  return /* @__PURE__ */ jsxs("div", { className: "border-t border-[#22313a] pt-4 first:border-t-0 first:pt-0", children: [
    /* @__PURE__ */ jsx("p", { className: "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#6f8694]", children: label }),
    /* @__PURE__ */ jsx("p", { className: cn("mt-2 text-base text-[#d6e3eb]", tone === "accent" && "text-[#f0cb7a]"), children: value })
  ] });
}
function ProgressRail({
  profile,
  previewPercent,
  previewCompletedFields
}) {
  const activePercent = previewPercent ?? profile?.profileCompletionPercent ?? 0;
  const activeCompletedFields = previewCompletedFields ?? Math.round((profile?.profileCompletionPercent ?? 0) / 100 * 8);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-end justify-between gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#6f8694]", children: "Profile completion" }),
          /* @__PURE__ */ jsxs("p", { className: "mt-2 font-display text-4xl tracking-[-0.04em] text-white", children: [
            activePercent,
            "%"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-[#9ab0bf]", children: [
          activeCompletedFields,
          "/8 core signals"
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "h-2 overflow-hidden rounded-full bg-[#0f171d]", children: /* @__PURE__ */ jsx(
        "div",
        {
          className: "h-full bg-[#d6ab54] transition-[width] duration-500 ease-out",
          style: { width: `${activePercent}%` }
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsx(RailMetric, { label: "Verification", value: profile ? formatVerificationStatus(profile.verificationStatus) : "Loading" }),
      /* @__PURE__ */ jsx(
        RailMetric,
        {
          label: "Visibility",
          tone: profile?.visibility === "recruiters_only" ? "accent" : "default",
          value: profile ? formatVisibility(profile.visibility) : "Loading"
        }
      ),
      /* @__PURE__ */ jsx(
        RailMetric,
        {
          label: "Opportunity status",
          tone: profile?.isOpenToOpportunities ? "accent" : "default",
          value: profile ? profile.isOpenToOpportunities ? "Open to opportunities" : "Paused" : "Loading"
        }
      )
    ] })
  ] });
}
function FieldShell({
  label,
  hint,
  children
}) {
  return /* @__PURE__ */ jsxs("label", { className: "block space-y-2", children: [
    /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
      /* @__PURE__ */ jsx("span", { className: "block text-sm font-medium text-[#211d18]", children: label }),
      hint ? /* @__PURE__ */ jsx("p", { className: "text-sm leading-6 text-[#6f665b]", children: hint }) : null
    ] }),
    children
  ] });
}
function SelectField(props) {
  return /* @__PURE__ */ jsx(
    "select",
    {
      ...props,
      className: cn(
        "flex h-11 w-full rounded-none border border-[#d4cabb] bg-white px-4 text-base text-[#1e1b15] outline-none transition-colors focus:border-[#b27c17] focus:ring-2 focus:ring-[#b27c17]/15",
        props.className
      )
    }
  );
}
function TextAreaField(props) {
  return /* @__PURE__ */ jsx(
    "textarea",
    {
      ...props,
      className: cn(
        "flex min-h-[176px] w-full rounded-none border border-[#d4cabb] bg-white px-4 py-3 text-base text-[#1e1b15] outline-none transition-colors placeholder:text-[#6b7280] focus:border-[#b27c17] focus:ring-2 focus:ring-[#b27c17]/15",
        props.className
      )
    }
  );
}
function InsightRow({
  icon,
  title,
  detail,
  tone = "default"
}) {
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: cn(
        "flex gap-3 border-t border-[#dacfbf] py-4 first:border-t-0 first:pt-0 transition-colors duration-200 hover:text-[#11161b]",
        tone === "accent" && "text-[#5d4310]"
      ),
      children: [
        /* @__PURE__ */ jsx("div", { className: "mt-1 text-[#b27c17]", children: icon }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
          /* @__PURE__ */ jsx("p", { className: "text-sm font-semibold text-[#211d18]", children: title }),
          /* @__PURE__ */ jsx("p", { className: "text-sm leading-6 text-[#675f54]", children: detail })
        ] })
      ]
    }
  );
}
function EmptyState({ title, description }) {
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-[320px] items-center justify-center px-8 py-16 text-center", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md space-y-3", children: [
    /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl tracking-[-0.03em] text-[#1b1814]", children: title }),
    /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: description })
  ] }) });
}
export {
  CandidateWorkspaceShell,
  EmptyState,
  FieldShell,
  InsightRow,
  ProgressRail,
  SelectField,
  TextAreaField
};
