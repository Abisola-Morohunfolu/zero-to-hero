import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  CircleCheck,
  Lightbulb,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getMe, provisionUser, type ProvisionResponse } from "@/api/auth";
import { useAuth } from "@/auth/auth-context";
import { getRouteFromAppUser, getRouteFromProvisioningNextStep } from "@/lib/auth-routing";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

function ToggleLink({
  children,
  isActive,
  search,
}: {
  children: ReactNode;
  isActive: boolean;
  search: { role: "candidate" | "recruiter"; mode: "signup" | "login" };
}) {
  return (
    <Link
      className={cn(
        "inline-flex h-full items-center justify-center rounded-[4px] px-4 py-[9px] text-[15px] font-medium transition-colors",
        isActive
          ? "border border-[#e8e2d7] bg-white text-[#00060d] shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
          : "text-[#43474b]",
      )}
      search={search}
      to="/auth"
    >
      {children}
    </Link>
  );
}

type AuthOutcome =
  | {
      kind: "provisioned";
      data: ProvisionResponse;
    }
  | {
      kind: "email_confirmation";
      email: string;
    };

type AuthFormValues = {
  firstName: string;
  lastName: string;
  organizationName: string;
  email: string;
  password: string;
};

export function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const auth = useAuth();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [authOutcome, setAuthOutcome] = useState<AuthOutcome | null>(null);
  const isCandidate = search.role !== "recruiter";
  const isSignup = search.mode !== "login";
  const isRecruiterSignup = isSignup && !isCandidate;
  const ctaLabel = isSignup
    ? `Create ${isCandidate ? "candidate" : "recruiter"} account`
    : `Log in as ${isCandidate ? "candidate" : "recruiter"}`;
  const headline = isSignup ? "Get started" : "Welcome back";
  const supportingCopy = isSignup
    ? "Join our professional ecosystem today."
    : "Pick up your career-readiness workflow where you left off.";
  const proTip = isCandidate
    ? "Complete your profile after signing up to increase visibility by 3x."
    : "Complete your company profile after signing up to improve matching quality.";
  const activeErrorMessage = errorMessage ?? auth.errorMessage;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      organizationName: "",
      email: "",
      password: "",
    },
    shouldUnregister: true,
  });

  useEffect(() => {
    if (auth.status !== "authenticated" || !auth.appUser) {
      return;
    }

    const destination = getRouteFromAppUser(auth.appUser);

    if (!destination) {
      return;
    }

    void navigate({ to: destination });
  }, [auth.appUser, auth.status, navigate]);

  const onSubmit = handleSubmit(async (values) => {
    const trimmedEmail = values.email.trim();
    const trimmedFirstName = values.firstName.trim();
    const trimmedLastName = values.lastName.trim();
    const trimmedOrganizationName = values.organizationName.trim();

    setErrorMessage(null);
    setAuthOutcome(null);

    try {
      const supabase = getSupabaseClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: values.password,
          options: {
            data: {
              first_name: trimmedFirstName || undefined,
              last_name: trimmedLastName || undefined,
              organization_name: isRecruiterSignup ? trimmedOrganizationName || undefined : undefined,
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
          intendedRole: isCandidate ? "candidate" : "recruiter",
          firstName: trimmedFirstName || undefined,
          lastName: trimmedLastName || undefined,
          organizationName: isRecruiterSignup ? trimmedOrganizationName || undefined : undefined,
        });
        auth.setAppUser(provisionedUser);

        const destination =
          getRouteFromProvisioningNextStep(provisionedUser.provisioning.nextStep) ??
          getRouteFromAppUser(provisionedUser);

        if (destination) {
          await navigate({ to: destination });
          return;
        }

        setAuthOutcome({ kind: "provisioned", data: provisionedUser });
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: values.password,
      });

      if (error) {
        throw error;
      }

      const accessToken = data.session.access_token;
      const existingAppUser = await getMe(accessToken);

      if (existingAppUser.user.platformRole) {
        auth.setAppUser(existingAppUser);

        const destination = getRouteFromAppUser(existingAppUser);

        if (destination) {
          await navigate({ to: destination });
          return;
        }

        setErrorMessage(
          existingAppUser.user.accountStatus === "suspended"
            ? "This account is suspended."
            : "This account is signed in but does not have an available app destination.",
        );
        return;
      }

      const provisionedUser = await provisionUser(accessToken, {
        intendedRole: isCandidate ? "candidate" : "recruiter",
        organizationName: !isCandidate ? trimmedOrganizationName || undefined : undefined,
      });
      auth.setAppUser(provisionedUser);

      const destination =
        getRouteFromProvisioningNextStep(provisionedUser.provisioning.nextStep) ??
        getRouteFromAppUser(provisionedUser);

      if (destination) {
        await navigate({ to: destination });
        return;
      }

      setAuthOutcome({ kind: "provisioned", data: provisionedUser });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Authentication failed.");
    }
  });

  return (
    <main className="min-h-screen bg-[#242120]">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative overflow-hidden bg-[#0c1318] text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(24,44,54,0.55),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(178,124,23,0.1),transparent_28%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(60deg,rgba(0,6,13,1)_0%,rgba(0,6,13,0.92)_35%,rgba(0,6,13,0.68)_100%)]" />

          <div className="relative flex min-h-[22rem] h-full flex-col justify-between px-6 py-10 sm:px-10 lg:px-16 lg:py-16">
            <Link className="font-display text-[2rem] leading-none tracking-[-0.04em] text-white" to="/">
              Zero to Hero
            </Link>

            <div className="max-w-[28rem] space-y-6 lg:space-y-8">
              <h1 className="font-display text-[3rem] leading-[1.1] tracking-[-0.03em] text-white sm:text-[4.75rem]">
                Empowering global talent to thrive.
              </h1>
              <p className="max-w-[22rem] text-lg leading-[1.8] text-[#7b8892]">
                Join the career-readiness platform for international talent. Your journey from potential
                to professional starts here.
              </p>
            </div>

            <div className="flex items-center gap-4 text-sm text-[#7b8892]">
              <div className="flex -space-x-2">
                <span className="size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" />
                <span className="size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" />
                <span className="size-8 rounded-[10px] border border-[#1f3642] bg-transparent sm:size-10" />
              </div>
              <p>Trusted by 10,000+ candidates globally</p>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#fff8ef] px-6 py-10 sm:px-10 lg:px-16 lg:py-16">
          <div className="mx-auto flex w-full max-w-[30rem] flex-col gap-10 lg:pt-8">
            <div className="space-y-1 text-center">
              <h2 className="font-display text-[2.5rem] leading-[1.2] tracking-[-0.02em] text-[#00060d]">
                {headline}
              </h2>
              <p className="text-base leading-6 text-[#43474b]">{supportingCopy}</p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-[4px] border border-[#e8e2d7] bg-[#f4ede2] p-[5px]">
                <ToggleLink
                  isActive={isSignup}
                  search={{ role: isCandidate ? "candidate" : "recruiter", mode: "signup" }}
                >
                  Create account
                </ToggleLink>
                <ToggleLink
                  isActive={!isSignup}
                  search={{ role: isCandidate ? "candidate" : "recruiter", mode: "login" }}
                >
                  Log in
                </ToggleLink>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Link
                  className={cn(
                    "inline-flex h-[60px] items-center justify-center gap-2 rounded-[2px] border px-6 text-base transition-colors",
                    isCandidate
                      ? "border-2 border-[#00060d] bg-white text-[#00060d]"
                      : "border border-[#e8e2d7] bg-[#faf3e8] text-[#43474b]",
                  )}
                  search={{ role: "candidate", mode: isSignup ? "signup" : "login" }}
                  to="/auth"
                >
                  <UserRound className="size-4" />
                  Candidate
                </Link>
                <Link
                  className={cn(
                    "inline-flex h-[60px] items-center justify-center gap-2 rounded-[2px] border px-6 text-base transition-colors",
                    !isCandidate
                      ? "border-2 border-[#00060d] bg-white text-[#00060d]"
                      : "border border-[#e8e2d7] bg-[#faf3e8] text-[#43474b]",
                  )}
                  search={{ role: "recruiter", mode: isSignup ? "signup" : "login" }}
                  to="/auth"
                >
                  <BriefcaseBusiness className="size-4" />
                  Recruiter
                </Link>
              </div>
            </div>

            <form className="space-y-6" onSubmit={onSubmit}>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  className="h-[42px] rounded-none border border-[#e8e2d7] bg-white text-base font-normal text-[#1e1b15] hover:bg-[#faf7f2]"
                  disabled
                  type="button"
                  variant="outline"
                >
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-[conic-gradient(from_180deg,#34a853_0_25%,#fbbc05_25%_50%,#ea4335_50%_75%,#4285f4_75%_100%)] text-[10px] font-semibold text-white">
                    G
                  </span>
                  Google soon
                </Button>
                <Button
                  className="h-[42px] rounded-none border border-[#e8e2d7] bg-white text-base font-normal text-[#1e1b15] hover:bg-[#faf7f2]"
                  disabled
                  type="button"
                  variant="outline"
                >
                  <span className="inline-flex size-5 items-center justify-center rounded-[4px] bg-[#0a66c2] text-[10px] font-bold text-white">
                    in
                  </span>
                  LinkedIn soon
                </Button>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-[#e8e2d7]" />
                <span className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#43474b]">
                  Or email
                </span>
                <div className="h-px flex-1 bg-[#e8e2d7]" />
              </div>

              <div className="space-y-4">
                {isSignup ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field error={errors.firstName?.message} label="First name">
                      <Input placeholder="John" {...register("firstName")} />
                    </Field>
                    <Field error={errors.lastName?.message} label="Last name">
                      <Input placeholder="Doe" {...register("lastName")} />
                    </Field>
                  </div>
                ) : null}

                {isRecruiterSignup ? (
                  <Field error={errors.organizationName?.message} label="Company name">
                    <Input
                      placeholder="Acme Talent"
                      {...register("organizationName", {
                        required: "Enter your company or organization name to continue.",
                        validate: (value) =>
                          value.trim().length > 0 || "Enter your company or organization name to continue.",
                      })}
                    />
                  </Field>
                ) : null}

                <Field error={errors.email?.message} label="Email address">
                  <Input
                    placeholder="name@company.com"
                    type="email"
                    {...register("email", {
                      required: "Enter your email address.",
                      validate: (value) => value.trim().length > 0 || "Enter your email address.",
                    })}
                  />
                </Field>

                <Field
                  error={errors.password?.message}
                  hint={isSignup ? "Min. 8 characters with at least one number." : undefined}
                  label="Password"
                >
                  <Input
                    placeholder="••••••••"
                    type="password"
                    {...register("password", {
                      required: "Enter your password.",
                    })}
                  />
                </Field>
              </div>

              <Button
                className="h-[57px] w-full rounded-[4px] bg-[#b27c17] text-base font-normal text-white shadow-[0_10px_15px_-3px_rgba(178,124,23,0.1),0_4px_6px_-4px_rgba(178,124,23,0.1)] hover:bg-[#9b6c15]"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? (isSignup ? "Creating account..." : "Logging in...") : ctaLabel}
              </Button>

              {activeErrorMessage ? (
                <p className="rounded-[4px] border border-[#e7c9c0] bg-[#fff1ed] px-4 py-3 text-sm text-[#8a3b2e]">
                  {activeErrorMessage}
                </p>
              ) : null}

              {authOutcome?.kind === "email_confirmation" ? (
                <div className="rounded-[4px] border border-[#d4dbc9] bg-[#f3f7ea] px-4 py-3 text-sm text-[#2f5d34]">
                  Check {authOutcome.email} for a verification link, then log in to complete account setup.
                </div>
              ) : null}

              {authOutcome?.kind === "provisioned" ? (
                <div className="rounded-[4px] border border-[#d4dbc9] bg-[#f3f7ea] px-4 py-3 text-sm text-[#2f5d34]">
                  Signed in as {authOutcome.data.user.platformRole ?? "user"}. Next step:{" "}
                  {authOutcome.data.provisioning.nextStep}.
                </div>
              ) : null}
            </form>

            <div className="space-y-4 pt-2 text-center">
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-[#24686c]">
                <span className="inline-flex items-center gap-1">
                  <CircleCheck className="size-4" />
                  Free to join
                </span>
                <span className="inline-flex items-center gap-1">
                  <LockKeyhole className="size-4" />
                  No CV required
                </span>
              </div>

              <p className="mx-auto max-w-[26rem] text-sm leading-[1.625] text-[#43474b]">
                By clicking "{isSignup ? "Create account" : "Log in"}" you agree to our{" "}
                <a className="font-medium text-[#00060d] underline" href="#terms">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a className="font-medium text-[#00060d] underline" href="#privacy">
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          </div>

          <div className="mt-8 lg:absolute lg:bottom-6 lg:right-6 lg:mt-0">
            <Card className="max-w-[320px] rounded-none border-[rgba(178,124,23,0.2)] bg-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
              <CardContent className="flex items-start gap-4 p-4">
                <Lightbulb className="mt-0.5 size-5 text-[#b27c17]" />
                <div className="space-y-1">
                  <p className="text-base text-[#00060d]">Pro Tip</p>
                  <p className="text-sm leading-[1.5] text-[#43474b]">{proTip}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}

function Field({
  children,
  error,
  hint,
  label,
}: {
  children: ReactNode;
  error?: string;
  hint?: string;
  label: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#43474b]">
        {label}
      </span>
      {children}
      {error ? <span className="block text-[11px] leading-[1.5] text-[#8a3b2e]">{error}</span> : null}
      {!error && hint ? <span className="block text-[11px] leading-[1.5] text-[#43474b]">{hint}</span> : null}
    </label>
  );
}
