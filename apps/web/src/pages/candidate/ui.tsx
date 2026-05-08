import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { forwardRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";

import type { CandidateProfile } from "@/api/candidate";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CandidateWorkspaceShellProps = {
  badge: string;
  rail: ReactNode;
  utilityAction?: ReactNode;
  children: ReactNode;
};

export function CandidateWorkspaceShell({
  badge,
  rail,
  utilityAction,
  children,
}: CandidateWorkspaceShellProps) {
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

  return (
    <main className="min-h-screen bg-[#0f171d] text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#22313a] pb-5">
          <div className="space-y-2">
            <Link className="font-display text-[2rem] leading-none tracking-[-0.04em] text-white" to="/">
              Zero to Hero
            </Link>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d6ab54]">{badge}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {utilityAction}
            <Button asChild className="rounded-[4px] bg-[#152028] px-5 text-white hover:bg-[#1a2730]">
              <Link to="/resources">Resources</Link>
            </Button>
            <Button
              className="rounded-[4px] border border-[#2f4655] bg-transparent px-5 text-white hover:bg-[#16232c]"
              disabled={isSigningOut}
              onClick={handleSignOut}
              type="button"
              variant="outline"
            >
              {isSigningOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5 py-5">
          {rail}
          <section className="border border-[#24323d] bg-[#f7f1e7] text-[#1b1814]">{children}</section>
        </div>
      </div>
    </main>
  );
}

export function ProgressRail({
  profile,
  currentStep,
  previewPercent,
  previewCompletedFields,
}: {
  profile: CandidateProfile | null;
  currentStep?: string;
  previewPercent?: number;
  previewCompletedFields?: number;
}) {
  const activePercent = previewPercent ?? profile?.profileCompletionPercent ?? 0;
  const activeCompletedFields =
    previewCompletedFields ?? Math.round(((profile?.profileCompletionPercent ?? 0) / 100) * 8);

  return (
    <div className="border border-[#24323d] bg-[#152028] px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#6f8694]">
            Profile completion
          </p>
          {currentStep ? <p className="mt-1 text-sm text-[#d6e3eb]">{currentStep}</p> : null}
        </div>
        <p className="text-sm text-[#9ab0bf]">
          <span className="font-display text-2xl leading-none text-white">{activePercent}%</span>
          <span className="ml-3">{activeCompletedFields}/8 core signals</span>
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#0f171d]">
        <div
          className="h-full bg-[#d6ab54] transition-[width] duration-500 ease-out"
          style={{ width: `${activePercent}%` }}
        />
      </div>
    </div>
  );
}

export function FieldShell({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <div className="space-y-1">
        <span className="block text-sm font-medium text-[#211d18]">{label}</span>
        {hint ? <p className="text-sm leading-6 text-[#6f665b]">{hint}</p> : null}
      </div>
      {children}
    </label>
  );
}

export const SelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => {
    return (
      <select
        {...props}
        className={cn(
          "flex h-11 w-full rounded-none border border-[#d4cabb] bg-white px-4 text-base text-[#1e1b15] outline-none transition-colors focus:border-[#b27c17] focus:ring-2 focus:ring-[#b27c17]/15",
          className,
        )}
        ref={ref}
      />
    );
  },
);

SelectField.displayName = "SelectField";

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        {...props}
        className={cn(
          "flex min-h-[176px] w-full rounded-none border border-[#d4cabb] bg-white px-4 py-3 text-base text-[#1e1b15] outline-none transition-colors placeholder:text-[#6b7280] focus:border-[#b27c17] focus:ring-2 focus:ring-[#b27c17]/15",
          className,
        )}
        ref={ref}
      />
    );
  },
);

TextAreaField.displayName = "TextAreaField";

export function InsightRow({
  icon,
  title,
  detail,
  tone = "default",
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  tone?: "default" | "accent";
}) {
  return (
    <div
      className={cn(
        "flex gap-3 border-t border-[#dacfbf] py-4 first:border-t-0 first:pt-0 transition-colors duration-200 hover:text-[#11161b]",
        tone === "accent" && "text-[#5d4310]",
      )}
    >
      <div className="mt-1 text-[#b27c17]">{icon}</div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#211d18]">{title}</p>
        <p className="text-sm leading-6 text-[#675f54]">{detail}</p>
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex min-h-[320px] items-center justify-center px-8 py-16 text-center">
      <div className="max-w-md space-y-3">
        <h2 className="font-display text-3xl tracking-[-0.03em] text-[#1b1814]">{title}</h2>
        <p className="text-sm leading-7 text-[#675f54]">{description}</p>
      </div>
    </div>
  );
}
