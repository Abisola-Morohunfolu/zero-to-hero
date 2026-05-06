import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import { getCandidateProfile, updateCandidateProfile } from "@/api/candidate";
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
  visibilityOptions,
  workAuthorizationOptions
} from "./shared";
import {
  CandidateWorkspaceShell,
  EmptyState,
  FieldShell,
  ProgressRail,
  SelectField,
  TextAreaField
} from "./ui";
function CandidateOnboardingPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [loadErrorMessage, setLoadErrorMessage] = useState(null);
  const [saveMessage, setSaveMessage] = useState(null);
  const [submitErrorMessage, setSubmitErrorMessage] = useState(null);
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { isSubmitting }
  } = useForm({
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
      isOpenToOpportunities: true
    }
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
    isOpenToOpportunities: formValues.isOpenToOpportunities ?? true
  });
  useEffect(() => {
    const accessToken = auth.accessToken;
    if (!accessToken) {
      setIsLoadingProfile(false);
      setLoadErrorMessage("No candidate session is available.");
      return;
    }
    let isActive = true;
    async function loadProfile(activeAccessToken) {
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
        isOpenToOpportunities: values.isOpenToOpportunities
      });
      setProfile(response.candidateProfile);
      reset(buildFormValues(response.candidateProfile));
      setSaveMessage(
        response.candidateProfile.onboardingStatus === "completed" ? "Your profile is complete. Routing you to the dashboard." : "Profile progress saved."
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
  return /* @__PURE__ */ jsx(
    CandidateWorkspaceShell,
    {
      badge: "Candidate onboarding",
      description: "Fill the profile signals recruiters actually use in a first pass. The dashboard unlocks once the core basics are complete.",
      rail: /* @__PURE__ */ jsx(ProgressRail, { profile, previewCompletedFields: completionPreview.completedFields, previewPercent: completionPreview.percent }),
      title: "Build the candidate story recruiters can scan quickly.",
      utilityAction: auth.appUser?.candidateProfile?.onboardingStatus === "completed" ? /* @__PURE__ */ jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#d6ab54] px-5 text-[#11161b] hover:bg-[#c19846]", children: /* @__PURE__ */ jsx(Link, { to: AUTH_APP_ROUTES.candidateDashboard, children: "View dashboard" }) }) : null,
      children: isLoadingProfile ? /* @__PURE__ */ jsx(
        EmptyState,
        {
          description: "We are loading the candidate profile and calculating the current completion signals.",
          title: "Preparing your workspace"
        }
      ) : loadErrorMessage ? /* @__PURE__ */ jsx(EmptyState, { description: loadErrorMessage, title: "Candidate profile unavailable" }) : /* @__PURE__ */ jsxs("div", { className: "grid gap-0 xl:grid-cols-[minmax(0,1fr)_320px]", children: [
        /* @__PURE__ */ jsx("div", { className: "border-b border-[#dacfbf] p-8 sm:p-10 xl:border-b-0 xl:border-r", children: /* @__PURE__ */ jsxs("div", { className: "max-w-3xl space-y-8", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Candidate profile basics" }),
            /* @__PURE__ */ jsx("p", { className: "max-w-2xl text-sm leading-7 text-[#675f54]", children: "This pass focuses on the profile details that determine whether your account looks coherent, searchable, and recruiter-ready in a quick demo." })
          ] }),
          saveMessage ? /* @__PURE__ */ jsx("p", { className: "border border-[#d6c18a] bg-[#f7e7ba] px-4 py-3 text-sm text-[#5d4310]", children: saveMessage }) : null,
          submitErrorMessage ? /* @__PURE__ */ jsx("p", { className: "border border-[#d6a39b] bg-[#f7ddd8] px-4 py-3 text-sm text-[#7e2d20]", children: submitErrorMessage }) : null,
          /* @__PURE__ */ jsxs("form", { className: "space-y-8", onSubmit, children: [
            /* @__PURE__ */ jsxs("section", { className: "space-y-5", children: [
              /* @__PURE__ */ jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [
                /* @__PURE__ */ jsx(FieldShell, { label: "First name", children: /* @__PURE__ */ jsx(Input, { placeholder: "Ada", ...register("firstName") }) }),
                /* @__PURE__ */ jsx(FieldShell, { label: "Last name", children: /* @__PURE__ */ jsx(Input, { placeholder: "Okafor", ...register("lastName") }) })
              ] }),
              /* @__PURE__ */ jsx(FieldShell, { hint: "The line that should explain your value in one sentence.", label: "Headline", children: /* @__PURE__ */ jsx(Input, { placeholder: "Graduate analyst focused on operations and customer growth", ...register("headline") }) })
            ] }),
            /* @__PURE__ */ jsxs("section", { className: "space-y-5", children: [
              /* @__PURE__ */ jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [
                /* @__PURE__ */ jsx(FieldShell, { label: "Current city", children: /* @__PURE__ */ jsx(Input, { placeholder: "Manchester", ...register("currentCity") }) }),
                /* @__PURE__ */ jsx(FieldShell, { label: "Target role", children: /* @__PURE__ */ jsx(Input, { placeholder: "Operations analyst", ...register("targetRole") }) })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [
                /* @__PURE__ */ jsx(FieldShell, { label: "Work authorization", children: /* @__PURE__ */ jsxs(SelectField, { ...register("workAuthorizationStatus"), children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select status" }),
                  workAuthorizationOptions.map((option) => /* @__PURE__ */ jsx("option", { value: option.value, children: option.label }, option.value))
                ] }) }),
                /* @__PURE__ */ jsx(FieldShell, { label: "Career stage", children: /* @__PURE__ */ jsxs(SelectField, { ...register("careerStage"), children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select stage" }),
                  careerStageOptions.map((option) => /* @__PURE__ */ jsx("option", { value: option.value, children: option.label }, option.value))
                ] }) })
              ] })
            ] }),
            /* @__PURE__ */ jsx("section", { className: "space-y-5", children: /* @__PURE__ */ jsx(
              FieldShell,
              {
                hint: "Keep this tight: the goal is a recruiter-readable summary, not a full cover letter.",
                label: "Professional summary",
                children: /* @__PURE__ */ jsx(
                  TextAreaField,
                  {
                    placeholder: "I recently moved into the UK market and bring customer operations, reporting, and cross-functional coordination experience...",
                    ...register("bio")
                  }
                )
              }
            ) }),
            /* @__PURE__ */ jsx("section", { className: "space-y-5", children: /* @__PURE__ */ jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [
              /* @__PURE__ */ jsx(
                FieldShell,
                {
                  hint: "Private keeps the profile hidden until you are comfortable with the summary.",
                  label: "Visibility",
                  children: /* @__PURE__ */ jsx(SelectField, { ...register("visibility"), children: visibilityOptions.map((option) => /* @__PURE__ */ jsx("option", { value: option.value, children: option.label }, option.value)) })
                }
              ),
              /* @__PURE__ */ jsxs("label", { className: "flex h-full items-center gap-3 border border-[#d4cabb] bg-white px-4 py-4 text-sm text-[#211d18]", children: [
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    className: "size-4 rounded border-[#bda990] accent-[#b27c17]",
                    type: "checkbox",
                    ...register("isOpenToOpportunities")
                  }
                ),
                /* @__PURE__ */ jsx("span", { className: "leading-6", children: "Open to opportunities and recruiter outreach" })
              ] })
            ] }) }),
            /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-4 border-t border-[#dacfbf] pt-6", children: [
              /* @__PURE__ */ jsx(
                Button,
                {
                  className: "rounded-[4px] bg-[#11161b] px-6 text-white hover:bg-[#1b252d]",
                  disabled: isSubmitting,
                  size: "lg",
                  type: "submit",
                  children: isSubmitting ? "Saving..." : completionPreview.percent === 100 ? "Complete profile" : "Save progress"
                }
              ),
              /* @__PURE__ */ jsx("p", { className: "text-sm leading-6 text-[#675f54]", children: completionPreview.percent === 100 ? "All core fields are filled. Saving will send you to the dashboard." : `${8 - completionPreview.completedFields} core signal${8 - completionPreview.completedFields === 1 ? "" : "s"} still missing.` })
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ jsx("aside", { className: "bg-[#efe4d2] p-8", children: /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "What unlocks the demo" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: "The dashboard becomes the default route as soon as the core profile fields are complete." })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-1", children: Object.entries(completionFieldLabels).map(([field, label]) => {
            const isComplete = !previewMissingSignals.includes(label);
            return /* @__PURE__ */ jsxs(
              "div",
              {
                className: cn(
                  "flex items-center justify-between border-t border-[#dacfbf] py-3 first:border-t-0 transition-transform duration-200 hover:translate-x-1",
                  isComplete ? "text-[#1b1814]" : "text-[#746b5f]"
                ),
                children: [
                  /* @__PURE__ */ jsx("span", { className: "text-sm", children: label }),
                  /* @__PURE__ */ jsx("span", { className: cn("text-xs font-semibold uppercase tracking-[0.16em]", isComplete ? "text-[#8c7341]" : "text-[#9c9388]"), children: isComplete ? "Ready" : "Missing" })
                ]
              },
              field
            );
          }) }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2 border-t border-[#dacfbf] pt-5", children: [
            /* @__PURE__ */ jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Current state" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: missingSignalCount === 0 ? "Your profile already has the baseline information needed for the demo dashboard." : `Right now ${missingSignalCount} core signal${missingSignalCount === 1 ? "" : "s"} are still missing from the saved profile.` })
          ] })
        ] }) })
      ] })
    }
  );
}
export {
  CandidateOnboardingPage
};
