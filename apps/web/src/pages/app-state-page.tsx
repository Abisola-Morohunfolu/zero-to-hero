import type { ReactNode } from "react";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";

import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type AppStatePageProps = {
  badge: string;
  title: string;
  description: string;
  details: string[];
};

function AppStatePage({ badge, title, description, details }: AppStatePageProps) {
  const navigate = useNavigate();
  const auth = useAuth();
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
    <main className="min-h-screen bg-[#11161b] px-6 py-10 text-white sm:px-10 lg:px-16 lg:py-16">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center">
        <Card className="w-full rounded-none border-[#24323d] bg-[#152028] text-white shadow-[0_30px_60px_rgba(0,0,0,0.25)]">
          <CardContent className="grid gap-10 p-8 lg:grid-cols-[1.2fr_0.8fr] lg:p-12">
            <section className="space-y-6">
              <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#d6ab54]">
                {badge}
              </p>
              <div className="space-y-3">
                <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] text-white sm:text-5xl">
                  {title}
                </h1>
                <p className="max-w-2xl text-base leading-7 text-[#9ab0bf]">{description}</p>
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

            <section className="rounded-[4px] border border-[#24323d] bg-[#0f171d] p-6">
              <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#6b7d89]">
                Next steps
              </p>
              <div className="mt-4 space-y-3">
                {details.map((detail) => (
                  <StepRow key={detail}>{detail}</StepRow>
                ))}
              </div>
            </section>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function StepRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-[4px] border border-[#1d2a33] bg-[#111b22] px-4 py-3 text-sm leading-6 text-[#d6e3eb]">
      <span className="mt-[0.35rem] size-2 shrink-0 rounded-full bg-[#d6ab54]" />
      <p>{children}</p>
    </div>
  );
}

export function CandidateOnboardingPage() {
  return (
    <AppStatePage
      badge="Candidate onboarding"
      description="Your account is ready. The next step is completing profile and readiness basics so recruiter-facing signals are populated."
      details={[
        "Complete your profile basics, work authorization, and target role.",
        "Add education, experience, and skills to improve profile completion.",
        "Upload your CV and start the readiness checklist.",
      ]}
      title="Finish building your candidate profile."
    />
  );
}

export function CandidateDashboardPage() {
  return (
    <AppStatePage
      badge="Candidate dashboard"
      description="Your candidate onboarding state is marked complete. This route is the handoff point for the real dashboard once that feature is built."
      details={[
        "Review readiness progress and next actions.",
        "Browse student-friendly and early-career opportunities.",
        "Track applications and verification updates from one place.",
      ]}
      title="Your dashboard is the next destination."
    />
  );
}

export function RecruiterSetupPage() {
  return (
    <AppStatePage
      badge="Recruiter setup"
      description="Your account exists, but the organization setup is incomplete. This route is where company profile and hiring setup should begin."
      details={[
        "Add the remaining company profile and hiring context.",
        "Confirm who should belong to the recruiter organization.",
        "Prepare the first vacancy draft for moderation.",
      ]}
      title="Finish setting up your recruiter workspace."
    />
  );
}

export function RecruiterPendingReviewPage() {
  return (
    <AppStatePage
      badge="Pending review"
      description="Your recruiter organization was created successfully and is waiting for approval before candidate discovery and publishing are enabled."
      details={[
        "Your recruiter account is active but not yet approved.",
        "An admin needs to review the organization before live recruiting actions open up.",
        "Once approved, this route should send you to the recruiter dashboard automatically.",
      ]}
      title="Your recruiter account is waiting for approval."
    />
  );
}

export function RecruiterDashboardPage() {
  return (
    <AppStatePage
      badge="Recruiter dashboard"
      description="Your recruiter organization is approved. This route is the handoff point for the real recruiter workspace."
      details={[
        "Review open roles, candidate activity, and shortlist pipeline.",
        "Create or manage vacancies for the organization.",
        "Move candidates through saved, reviewing, interview, and offer stages.",
      ]}
      title="Your recruiter dashboard is ready."
    />
  );
}
