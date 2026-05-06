import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";

import { getCandidateProfile, updateCandidateProfile, type CandidateProfile } from "@/api/candidate";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_APP_ROUTES, getRouteFromAppUser } from "@/lib/auth-routing";
import { cn } from "@/lib/utils";

import {
  buildFormValues,
  buildPreviewProfile,
  careerStageOptions,
  completionFieldLabels,
  getCompletionPreview,
  getMissingProfileSignals,
  type CandidateProfileFormValues,
  visibilityOptions,
  workAuthorizationOptions,
} from "./shared";
import {
  CandidateWorkspaceShell,
  EmptyState,
  FieldShell,
  ProgressRail,
  SelectField,
  TextAreaField,
} from "./ui";

export function CandidateOnboardingPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CandidateProfileFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      headline: "",
      bio: "",
      currentCity: "",
      targetRole: "",
      workAuthorizationStatus: "",
      careerStage: "",
      visibility: "private",
      isOpenToOpportunities: true,
    },
  });
  const formValues = useWatch({ control });
  const completionPreview = getCompletionPreview({
    firstName: formValues.firstName ?? "",
    lastName: formValues.lastName ?? "",
    headline: formValues.headline ?? "",
    bio: formValues.bio ?? "",
    currentCity: formValues.currentCity ?? "",
    targetRole: formValues.targetRole ?? "",
    workAuthorizationStatus: formValues.workAuthorizationStatus ?? "",
    careerStage: formValues.careerStage ?? "",
    visibility: formValues.visibility ?? "private",
    isOpenToOpportunities: formValues.isOpenToOpportunities ?? true,
  });

  useEffect(() => {
    const accessToken = auth.accessToken;

    if (!accessToken) {
      setIsLoadingProfile(false);
      setLoadErrorMessage("No candidate session is available.");
      return;
    }

    let isActive = true;

    async function loadProfile(activeAccessToken: string) {
      setIsLoadingProfile(true);
      setLoadErrorMessage(null);

      try {
        const response = await getCandidateProfile(activeAccessToken);

        if (!isActive) {
          return;
        }

        setProfile(response.candidateProfile);
        reset(buildFormValues(response.candidateProfile));
      } catch (error) {
        if (!isActive) {
          return;
        }

        setLoadErrorMessage(error instanceof Error ? error.message : "The candidate profile could not be loaded.");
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
  }, [auth.accessToken, reset]);

  const missingSignalCount = profile ? getMissingProfileSignals(profile).length : 8;
  const previewProfile = buildPreviewProfile(profile, formValues, completionPreview.percent);
  const previewMissingSignals = getMissingProfileSignals(previewProfile);

  const onSubmit = handleSubmit(async (values) => {
    if (!auth.accessToken) {
      setSubmitErrorMessage("No candidate session is available.");
      return;
    }

    setSubmitErrorMessage(null);
    setSaveMessage(null);

    try {
      const response = await updateCandidateProfile(auth.accessToken, {
        firstName: values.firstName,
        lastName: values.lastName,
        headline: values.headline,
        bio: values.bio,
        currentCity: values.currentCity,
        targetRole: values.targetRole,
        workAuthorizationStatus: values.workAuthorizationStatus || null,
        careerStage: values.careerStage || null,
        visibility: values.visibility,
        isOpenToOpportunities: values.isOpenToOpportunities,
      });

      setProfile(response.candidateProfile);
      reset(buildFormValues(response.candidateProfile));
      setSaveMessage(
        response.candidateProfile.onboardingStatus === "completed"
          ? "Your profile is complete. Routing you to the dashboard."
          : "Profile progress saved.",
      );

      const refreshedAppUser = await auth.refreshAppUser();
      const destination = refreshedAppUser ? getRouteFromAppUser(refreshedAppUser) : null;

      if (destination === AUTH_APP_ROUTES.candidateDashboard) {
        await navigate({ to: destination });
      }
    } catch (error) {
      setSubmitErrorMessage(error instanceof Error ? error.message : "The candidate profile could not be saved.");
    }
  });

  return (
    <CandidateWorkspaceShell
      badge="Candidate onboarding"
      description="Fill the profile signals recruiters actually use in a first pass. The dashboard unlocks once the core basics are complete."
      rail={<ProgressRail profile={profile} previewCompletedFields={completionPreview.completedFields} previewPercent={completionPreview.percent} />}
      title="Build the candidate story recruiters can scan quickly."
      utilityAction={
        auth.appUser?.candidateProfile?.onboardingStatus === "completed" ? (
          <Button asChild className="rounded-[4px] bg-[#d6ab54] px-5 text-[#11161b] hover:bg-[#c19846]">
            <Link to={AUTH_APP_ROUTES.candidateDashboard}>View dashboard</Link>
          </Button>
        ) : null
      }
    >
      {isLoadingProfile ? (
        <EmptyState
          description="We are loading the candidate profile and calculating the current completion signals."
          title="Preparing your workspace"
        />
      ) : loadErrorMessage ? (
        <EmptyState description={loadErrorMessage} title="Candidate profile unavailable" />
      ) : (
        <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="border-b border-[#dacfbf] p-8 sm:p-10 xl:border-b-0 xl:border-r">
            <div className="max-w-3xl space-y-8">
              <div className="space-y-3">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">
                  Candidate profile basics
                </p>
                <p className="max-w-2xl text-sm leading-7 text-[#675f54]">
                  This pass focuses on the profile details that determine whether your account looks coherent,
                  searchable, and recruiter-ready in a quick demo.
                </p>
              </div>

              {saveMessage ? (
                <p className="border border-[#d6c18a] bg-[#f7e7ba] px-4 py-3 text-sm text-[#5d4310]">{saveMessage}</p>
              ) : null}

              {submitErrorMessage ? (
                <p className="border border-[#d6a39b] bg-[#f7ddd8] px-4 py-3 text-sm text-[#7e2d20]">
                  {submitErrorMessage}
                </p>
              ) : null}

              <form className="space-y-8" onSubmit={onSubmit}>
                <section className="space-y-5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <FieldShell label="First name">
                      <Input placeholder="Ada" {...register("firstName")} />
                    </FieldShell>
                    <FieldShell label="Last name">
                      <Input placeholder="Okafor" {...register("lastName")} />
                    </FieldShell>
                  </div>
                  <FieldShell hint="The line that should explain your value in one sentence." label="Headline">
                    <Input placeholder="Graduate analyst focused on operations and customer growth" {...register("headline")} />
                  </FieldShell>
                </section>

                <section className="space-y-5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <FieldShell label="Current city">
                      <Input placeholder="Manchester" {...register("currentCity")} />
                    </FieldShell>
                    <FieldShell label="Target role">
                      <Input placeholder="Operations analyst" {...register("targetRole")} />
                    </FieldShell>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <FieldShell label="Work authorization">
                      <SelectField {...register("workAuthorizationStatus")}>
                        <option value="">Select status</option>
                        {workAuthorizationOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </SelectField>
                    </FieldShell>

                    <FieldShell label="Career stage">
                      <SelectField {...register("careerStage")}>
                        <option value="">Select stage</option>
                        {careerStageOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </SelectField>
                    </FieldShell>
                  </div>
                </section>

                <section className="space-y-5">
                  <FieldShell
                    hint="Keep this tight: the goal is a recruiter-readable summary, not a full cover letter."
                    label="Professional summary"
                  >
                    <TextAreaField
                      placeholder="I recently moved into the UK market and bring customer operations, reporting, and cross-functional coordination experience..."
                      {...register("bio")}
                    />
                  </FieldShell>
                </section>

                <section className="space-y-5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <FieldShell
                      hint="Private keeps the profile hidden until you are comfortable with the summary."
                      label="Visibility"
                    >
                      <SelectField {...register("visibility")}>
                        {visibilityOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </SelectField>
                    </FieldShell>

                    <label className="flex h-full items-center gap-3 border border-[#d4cabb] bg-white px-4 py-4 text-sm text-[#211d18]">
                      <input
                        className="size-4 rounded border-[#bda990] accent-[#b27c17]"
                        type="checkbox"
                        {...register("isOpenToOpportunities")}
                      />
                      <span className="leading-6">Open to opportunities and recruiter outreach</span>
                    </label>
                  </div>
                </section>

                <div className="flex flex-wrap items-center gap-4 border-t border-[#dacfbf] pt-6">
                  <Button
                    className="rounded-[4px] bg-[#11161b] px-6 text-white hover:bg-[#1b252d]"
                    disabled={isSubmitting}
                    size="lg"
                    type="submit"
                  >
                    {isSubmitting ? "Saving..." : completionPreview.percent === 100 ? "Complete profile" : "Save progress"}
                  </Button>
                  <p className="text-sm leading-6 text-[#675f54]">
                    {completionPreview.percent === 100
                      ? "All core fields are filled. Saving will send you to the dashboard."
                      : `${8 - completionPreview.completedFields} core signal${8 - completionPreview.completedFields === 1 ? "" : "s"} still missing.`}
                  </p>
                </div>
              </form>
            </div>
          </div>

          <aside className="bg-[#efe4d2] p-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">What unlocks the demo</p>
                <p className="text-sm leading-7 text-[#675f54]">
                  The dashboard becomes the default route as soon as the core profile fields are complete.
                </p>
              </div>

              <div className="space-y-1">
                {Object.entries(completionFieldLabels).map(([field, label]) => {
                  const isComplete = !previewMissingSignals.includes(label);

                  return (
                    <div
                      key={field}
                      className={cn(
                        "flex items-center justify-between border-t border-[#dacfbf] py-3 first:border-t-0 transition-transform duration-200 hover:translate-x-1",
                        isComplete ? "text-[#1b1814]" : "text-[#746b5f]",
                      )}
                    >
                      <span className="text-sm">{label}</span>
                      <span className={cn("text-xs font-semibold uppercase tracking-[0.16em]", isComplete ? "text-[#8c7341]" : "text-[#9c9388]")}>
                        {isComplete ? "Ready" : "Missing"}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-[#dacfbf] pt-5">
                <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">Current state</p>
                <p className="text-sm leading-7 text-[#675f54]">
                  {missingSignalCount === 0
                    ? "Your profile already has the baseline information needed for the demo dashboard."
                    : `Right now ${missingSignalCount} core signal${missingSignalCount === 1 ? "" : "s"} are still missing from the saved profile.`}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </CandidateWorkspaceShell>
  );
}
