import { type ChangeEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import { CheckCircle2, FileText, Upload, Video } from "lucide-react";

import type { CandidateAssetType, CandidateProfileAsset } from "@/api/candidate";
import {
  useCandidateProfileQuery,
  useSkipCandidateAssetsStepMutation,
  useUpdateCandidateProfileMutation,
  useUploadCandidateAssetMutation,
} from "@/api/candidate/hooks";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_APP_ROUTES } from "@/lib/auth-routing";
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

type OnboardingStep = "profile" | "assets";

export function CandidateOnboardingPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState<OnboardingStep>("profile");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);
  const [assetMessage, setAssetMessage] = useState<string | null>(null);
  const [assetErrorMessage, setAssetErrorMessage] = useState<string | null>(null);
  const [uploadingAssetType, setUploadingAssetType] = useState<CandidateAssetType | null>(null);
  const profileQuery = useCandidateProfileQuery(auth.accessToken);
  const updateProfileMutation = useUpdateCandidateProfileMutation(auth.accessToken);
  const uploadAssetMutation = useUploadCandidateAssetMutation(auth.accessToken);
  const skipAssetsMutation = useSkipCandidateAssetsStepMutation(auth.accessToken);
  const profile = profileQuery.data?.candidateProfile ?? null;
  const candidateAssets = profileQuery.data?.candidateAssets ?? [];
  const activeCv = getActiveAsset(candidateAssets, "cv");
  const activeIntroVideo = getActiveAsset(candidateAssets, "intro_video");
  const profileAssetsStep = profileQuery.data?.candidateOnboardingSteps.profileAssets.status ?? "not_started";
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
    if (!profile) {
      return;
    }

    reset(buildFormValues(profile));
  }, [profile, reset]);

  const missingSignalCount = profile ? getMissingProfileSignals(profile).length : 8;
  const previewProfile = buildPreviewProfile(profile, formValues, completionPreview.percent);
  const previewMissingSignals = getMissingProfileSignals(previewProfile);
  const isProfileStepComplete = profile?.onboardingStatus === "completed" || completionPreview.percent === 100;

  const onSubmit = handleSubmit(async (values) => {
    if (!auth.accessToken) {
      setSubmitErrorMessage("No candidate session is available.");
      return;
    }

    setSubmitErrorMessage(null);
    setSaveMessage(null);

    try {
      const response = await updateProfileMutation.mutateAsync({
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

      reset(buildFormValues(response.candidateProfile));
      setSaveMessage(
        response.candidateProfile.onboardingStatus === "completed"
          ? "Profile basics saved. You can add a CV or intro video now, or skip this step."
          : "Profile progress saved.",
      );

      if (response.candidateProfile.onboardingStatus === "completed") {
        setActiveStep("assets");
      }
    } catch (error) {
      setSubmitErrorMessage(error instanceof Error ? error.message : "The candidate profile could not be saved.");
    }
  });

  async function handleAssetFileChange(assetType: CandidateAssetType, event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file) {
      return;
    }

    setAssetErrorMessage(null);
    setAssetMessage(null);
    setUploadingAssetType(assetType);

    try {
      await uploadAssetMutation.mutateAsync({ assetType, file });
      setAssetMessage(`${assetType === "cv" ? "CV" : "Intro video"} uploaded.`);
    } catch (error) {
      setAssetErrorMessage(error instanceof Error ? error.message : "The candidate asset could not be uploaded.");
    } finally {
      setUploadingAssetType(null);
    }
  }

  async function handleContinueFromAssets() {
    setAssetErrorMessage(null);
    setAssetMessage(null);

    try {
      await skipAssetsMutation.mutateAsync();
      await navigate({ to: AUTH_APP_ROUTES.candidateDashboard });
    } catch (error) {
      setAssetErrorMessage(error instanceof Error ? error.message : "The optional upload step could not be saved.");
    }
  }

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
      {profileQuery.isLoading ? (
        <EmptyState
          description="We are loading the candidate profile and calculating the current completion signals."
          title="Preparing your workspace"
        />
      ) : profileQuery.isError ? (
        <EmptyState
          description={profileQuery.error instanceof Error ? profileQuery.error.message : "The candidate profile could not be loaded."}
          title="Candidate profile unavailable"
        />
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

              <div className="grid gap-3 md:grid-cols-2">
                <button
                  className={cn(
                    "border px-4 py-4 text-left transition-colors",
                    activeStep === "profile"
                      ? "border-[#b27c17] bg-[#f7e7ba] text-[#1b1814]"
                      : "border-[#dacfbf] bg-white text-[#675f54] hover:border-[#b27c17]/60",
                  )}
                  onClick={() => setActiveStep("profile")}
                  type="button"
                >
                  <span className="block text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]">
                    Step 1
                  </span>
                  <span className="mt-2 block text-base font-semibold">Profile basics</span>
                  <span className="mt-1 block text-sm leading-6">Required for dashboard routing.</span>
                </button>
                <button
                  className={cn(
                    "border px-4 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                    activeStep === "assets"
                      ? "border-[#b27c17] bg-[#f7e7ba] text-[#1b1814]"
                      : "border-[#dacfbf] bg-white text-[#675f54] hover:border-[#b27c17]/60",
                  )}
                  disabled={!isProfileStepComplete}
                  onClick={() => setActiveStep("assets")}
                  type="button"
                >
                  <span className="block text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]">
                    Step 2
                  </span>
                  <span className="mt-2 block text-base font-semibold">CV and intro video</span>
                  <span className="mt-1 block text-sm leading-6">
                    Optional, currently {profileAssetsStep.replace(/_/g, " ")}.
                  </span>
                </button>
              </div>

              {activeStep === "profile" ? (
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
                    disabled={isSubmitting || updateProfileMutation.isPending}
                    size="lg"
                    type="submit"
                  >
                    {isSubmitting || updateProfileMutation.isPending
                      ? "Saving..."
                      : completionPreview.percent === 100
                        ? "Complete profile"
                        : "Save progress"}
                  </Button>
                  <p className="text-sm leading-6 text-[#675f54]">
                    {completionPreview.percent === 100
                      ? "All core fields are filled. Saving will open the optional upload step."
                      : `${8 - completionPreview.completedFields} core signal${8 - completionPreview.completedFields === 1 ? "" : "s"} still missing.`}
                  </p>
                </div>
                </form>
              ) : (
                <AssetUploadStep
                  activeCv={activeCv}
                  activeIntroVideo={activeIntroVideo}
                  assetErrorMessage={assetErrorMessage}
                  assetMessage={assetMessage}
                  isContinuing={skipAssetsMutation.isPending}
                  onAssetFileChange={handleAssetFileChange}
                  onBackToProfile={() => setActiveStep("profile")}
                  onContinue={handleContinueFromAssets}
                  uploadingAssetType={uploadingAssetType}
                />
              )}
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

function AssetUploadStep({
  activeCv,
  activeIntroVideo,
  assetErrorMessage,
  assetMessage,
  isContinuing,
  onAssetFileChange,
  onBackToProfile,
  onContinue,
  uploadingAssetType,
}: {
  activeCv: CandidateProfileAsset | null;
  activeIntroVideo: CandidateProfileAsset | null;
  assetErrorMessage: string | null;
  assetMessage: string | null;
  isContinuing: boolean;
  onAssetFileChange: (assetType: CandidateAssetType, event: ChangeEvent<HTMLInputElement>) => void;
  onBackToProfile: () => void;
  onContinue: () => void;
  uploadingAssetType: CandidateAssetType | null;
}) {
  const hasAnyAsset = Boolean(activeCv || activeIntroVideo);

  return (
    <section className="space-y-8">
      <div className="space-y-3">
        <p className="text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]">
          Optional candidate assets
        </p>
        <p className="max-w-2xl text-sm leading-7 text-[#675f54]">
          Save the files as private storage objects and keep only metadata in the application database. Candidates can
          skip this step and return later from the dashboard.
        </p>
      </div>

      {assetMessage ? (
        <p className="border border-[#d6c18a] bg-[#f7e7ba] px-4 py-3 text-sm text-[#5d4310]">{assetMessage}</p>
      ) : null}

      {assetErrorMessage ? (
        <p className="border border-[#d6a39b] bg-[#f7ddd8] px-4 py-3 text-sm text-[#7e2d20]">
          {assetErrorMessage}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <AssetUploadPanel
          asset={activeCv}
          assetType="cv"
          isUploading={uploadingAssetType === "cv"}
          onAssetFileChange={onAssetFileChange}
        />
        <AssetUploadPanel
          asset={activeIntroVideo}
          assetType="intro_video"
          isUploading={uploadingAssetType === "intro_video"}
          onAssetFileChange={onAssetFileChange}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-[#dacfbf] pt-6">
        <Button
          className="rounded-[4px] bg-[#11161b] px-6 text-white hover:bg-[#1b252d]"
          disabled={isContinuing}
          onClick={onContinue}
          size="lg"
          type="button"
        >
          {isContinuing ? "Saving..." : hasAnyAsset ? "Continue to dashboard" : "Skip for now"}
        </Button>
        <Button
          className="rounded-[4px] border-[#c8bda9] px-5 text-[#211d18] hover:bg-[#efe4d2]"
          onClick={onBackToProfile}
          type="button"
          variant="outline"
        >
          Edit profile basics
        </Button>
      </div>
    </section>
  );
}

function AssetUploadPanel({
  asset,
  assetType,
  isUploading,
  onAssetFileChange,
}: {
  asset: CandidateProfileAsset | null;
  assetType: CandidateAssetType;
  isUploading: boolean;
  onAssetFileChange: (assetType: CandidateAssetType, event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const isCv = assetType === "cv";
  const inputId = `candidate-${assetType}-upload`;
  const accept = isCv
    ? ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    : "video/mp4,video/quicktime,video/webm";

  return (
    <div className="border border-[#dacfbf] bg-white p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center bg-[#f7e7ba] text-[#8c7341]">
          {isCv ? <FileText className="size-5" /> : <Video className="size-5" />}
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-base font-semibold text-[#211d18]">{isCv ? "CV" : "Intro video"}</p>
          <p className="text-sm leading-6 text-[#675f54]">
            {isCv ? "PDF, DOC, or DOCX up to 10MB." : "MP4, MOV, or WebM up to 250MB."}
          </p>
        </div>
      </div>

      <div className="mt-5 min-h-[104px] border-t border-[#dacfbf] pt-4">
        {asset ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1f4d36]">
              <CheckCircle2 className="size-4" />
              <span>Uploaded</span>
            </div>
            <p className="break-words text-sm leading-6 text-[#211d18]">{asset.originalFileName}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8c7341]">
              {formatFileSize(asset.sizeBytes)}
            </p>
          </div>
        ) : (
          <p className="text-sm leading-7 text-[#675f54]">
            {isCv
              ? "Add the document recruiters will review after the first profile scan."
              : "Add a short personal intro when you want more context beyond the written profile."}
          </p>
        )}
      </div>

      <div className="mt-5">
        <input
          accept={accept}
          className="sr-only"
          disabled={isUploading}
          id={inputId}
          onChange={(event) => onAssetFileChange(assetType, event)}
          type="file"
        />
        <label
          className={cn(
            "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#11161b] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1b252d]",
            isUploading && "pointer-events-none opacity-60",
          )}
          htmlFor={inputId}
        >
          <Upload className="size-4" />
          {isUploading ? "Uploading..." : asset ? `Replace ${isCv ? "CV" : "video"}` : `Upload ${isCv ? "CV" : "video"}`}
        </label>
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
