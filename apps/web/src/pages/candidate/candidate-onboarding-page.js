import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useForm, useWatch } from "react-hook-form";
import { CheckCircle2, FileText, Upload, Video } from "lucide-react";
import { useCandidateProfileQuery, useSkipCandidateAssetsStepMutation, useUpdateCandidateProfileMutation, useUploadCandidateAssetMutation, } from "@/api/candidate/hooks";
import { useAuth } from "@/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_APP_ROUTES } from "@/lib/auth-routing";
import { cn } from "@/lib/utils";
import { buildFormValues, buildPreviewProfile, careerStageOptions, completionFieldLabels, getCompletionPreview, getMissingProfileSignals, visibilityOptions, workAuthorizationOptions, } from "./shared";
import { CandidateWorkspaceShell, EmptyState, FieldShell, ProgressRail, SelectField, TextAreaField, } from "./ui";
export function CandidateOnboardingPage() {
    const auth = useAuth();
    const navigate = useNavigate();
    const [activeStep, setActiveStep] = useState("profile");
    const [saveMessage, setSaveMessage] = useState(null);
    const [submitErrorMessage, setSubmitErrorMessage] = useState(null);
    const [assetMessage, setAssetMessage] = useState(null);
    const [assetErrorMessage, setAssetErrorMessage] = useState(null);
    const [uploadingAssetType, setUploadingAssetType] = useState(null);
    const profileQuery = useCandidateProfileQuery(auth.accessToken);
    const updateProfileMutation = useUpdateCandidateProfileMutation(auth.accessToken);
    const uploadAssetMutation = useUploadCandidateAssetMutation(auth.accessToken);
    const skipAssetsMutation = useSkipCandidateAssetsStepMutation(auth.accessToken);
    const profile = profileQuery.data?.candidateProfile ?? null;
    const candidateAssets = profileQuery.data?.candidateAssets ?? [];
    const activeCv = getActiveAsset(candidateAssets, "cv");
    const activeIntroVideo = getActiveAsset(candidateAssets, "intro_video");
    const profileAssetsStep = profileQuery.data?.candidateOnboardingSteps.profileAssets.status ?? "not_started";
    const { control, register, reset, handleSubmit, formState: { isSubmitting }, } = useForm({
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
            setSaveMessage(response.candidateProfile.onboardingStatus === "completed"
                ? "Profile basics saved. You can add a CV or intro video now, or skip this step."
                : "Profile progress saved.");
            if (response.candidateProfile.onboardingStatus === "completed") {
                setActiveStep("assets");
            }
        }
        catch (error) {
            setSubmitErrorMessage(error instanceof Error ? error.message : "The candidate profile could not be saved.");
        }
    });
    async function handleAssetFileChange(assetType, event) {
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
        }
        catch (error) {
            setAssetErrorMessage(error instanceof Error ? error.message : "The candidate asset could not be uploaded.");
        }
        finally {
            setUploadingAssetType(null);
        }
    }
    async function handleContinueFromAssets() {
        setAssetErrorMessage(null);
        setAssetMessage(null);
        try {
            await skipAssetsMutation.mutateAsync();
            await navigate({ to: AUTH_APP_ROUTES.candidateDashboard });
        }
        catch (error) {
            setAssetErrorMessage(error instanceof Error ? error.message : "The optional upload step could not be saved.");
        }
    }
    return (_jsx(CandidateWorkspaceShell, { badge: "Candidate onboarding", description: "Fill the profile signals recruiters actually use in a first pass. The dashboard unlocks once the core basics are complete.", rail: _jsx(ProgressRail, { profile: profile, previewCompletedFields: completionPreview.completedFields, previewPercent: completionPreview.percent }), title: "Build the candidate story recruiters can scan quickly.", utilityAction: auth.appUser?.candidateProfile?.onboardingStatus === "completed" ? (_jsx(Button, { asChild: true, className: "rounded-[4px] bg-[#d6ab54] px-5 text-[#11161b] hover:bg-[#c19846]", children: _jsx(Link, { to: AUTH_APP_ROUTES.candidateDashboard, children: "View dashboard" }) })) : null, children: profileQuery.isLoading ? (_jsx(EmptyState, { description: "We are loading the candidate profile and calculating the current completion signals.", title: "Preparing your workspace" })) : profileQuery.isError ? (_jsx(EmptyState, { description: profileQuery.error instanceof Error ? profileQuery.error.message : "The candidate profile could not be loaded.", title: "Candidate profile unavailable" })) : (_jsxs("div", { className: "grid gap-0 xl:grid-cols-[minmax(0,1fr)_320px]", children: [_jsx("div", { className: "border-b border-[#dacfbf] p-8 sm:p-10 xl:border-b-0 xl:border-r", children: _jsxs("div", { className: "max-w-3xl space-y-8", children: [_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Candidate profile basics" }), _jsx("p", { className: "max-w-2xl text-sm leading-7 text-[#675f54]", children: "This pass focuses on the profile details that determine whether your account looks coherent, searchable, and recruiter-ready in a quick demo." })] }), saveMessage ? (_jsx("p", { className: "border border-[#d6c18a] bg-[#f7e7ba] px-4 py-3 text-sm text-[#5d4310]", children: saveMessage })) : null, submitErrorMessage ? (_jsx("p", { className: "border border-[#d6a39b] bg-[#f7ddd8] px-4 py-3 text-sm text-[#7e2d20]", children: submitErrorMessage })) : null, _jsxs("div", { className: "grid gap-3 md:grid-cols-2", children: [_jsxs("button", { className: cn("border px-4 py-4 text-left transition-colors", activeStep === "profile"
                                            ? "border-[#b27c17] bg-[#f7e7ba] text-[#1b1814]"
                                            : "border-[#dacfbf] bg-white text-[#675f54] hover:border-[#b27c17]/60"), onClick: () => setActiveStep("profile"), type: "button", children: [_jsx("span", { className: "block text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]", children: "Step 1" }), _jsx("span", { className: "mt-2 block text-base font-semibold", children: "Profile basics" }), _jsx("span", { className: "mt-1 block text-sm leading-6", children: "Required for dashboard routing." })] }), _jsxs("button", { className: cn("border px-4 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60", activeStep === "assets"
                                            ? "border-[#b27c17] bg-[#f7e7ba] text-[#1b1814]"
                                            : "border-[#dacfbf] bg-white text-[#675f54] hover:border-[#b27c17]/60"), disabled: !isProfileStepComplete, onClick: () => setActiveStep("assets"), type: "button", children: [_jsx("span", { className: "block text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#8c7341]", children: "Step 2" }), _jsx("span", { className: "mt-2 block text-base font-semibold", children: "CV and intro video" }), _jsxs("span", { className: "mt-1 block text-sm leading-6", children: ["Optional, currently ", profileAssetsStep.replace(/_/g, " "), "."] })] })] }), activeStep === "profile" ? (_jsxs("form", { className: "space-y-8", onSubmit: onSubmit, children: [_jsxs("section", { className: "space-y-5", children: [_jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [_jsx(FieldShell, { label: "First name", children: _jsx(Input, { placeholder: "Ada", ...register("firstName") }) }), _jsx(FieldShell, { label: "Last name", children: _jsx(Input, { placeholder: "Okafor", ...register("lastName") }) })] }), _jsx(FieldShell, { hint: "The line that should explain your value in one sentence.", label: "Headline", children: _jsx(Input, { placeholder: "Graduate analyst focused on operations and customer growth", ...register("headline") }) })] }), _jsxs("section", { className: "space-y-5", children: [_jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [_jsx(FieldShell, { label: "Current city", children: _jsx(Input, { placeholder: "Manchester", ...register("currentCity") }) }), _jsx(FieldShell, { label: "Target role", children: _jsx(Input, { placeholder: "Operations analyst", ...register("targetRole") }) })] }), _jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [_jsx(FieldShell, { label: "Work authorization", children: _jsxs(SelectField, { ...register("workAuthorizationStatus"), children: [_jsx("option", { value: "", children: "Select status" }), workAuthorizationOptions.map((option) => (_jsx("option", { value: option.value, children: option.label }, option.value)))] }) }), _jsx(FieldShell, { label: "Career stage", children: _jsxs(SelectField, { ...register("careerStage"), children: [_jsx("option", { value: "", children: "Select stage" }), careerStageOptions.map((option) => (_jsx("option", { value: option.value, children: option.label }, option.value)))] }) })] })] }), _jsx("section", { className: "space-y-5", children: _jsx(FieldShell, { hint: "Keep this tight: the goal is a recruiter-readable summary, not a full cover letter.", label: "Professional summary", children: _jsx(TextAreaField, { placeholder: "I recently moved into the UK market and bring customer operations, reporting, and cross-functional coordination experience...", ...register("bio") }) }) }), _jsx("section", { className: "space-y-5", children: _jsxs("div", { className: "grid gap-5 md:grid-cols-2", children: [_jsx(FieldShell, { hint: "Private keeps the profile hidden until you are comfortable with the summary.", label: "Visibility", children: _jsx(SelectField, { ...register("visibility"), children: visibilityOptions.map((option) => (_jsx("option", { value: option.value, children: option.label }, option.value))) }) }), _jsxs("label", { className: "flex h-full items-center gap-3 border border-[#d4cabb] bg-white px-4 py-4 text-sm text-[#211d18]", children: [_jsx("input", { className: "size-4 rounded border-[#bda990] accent-[#b27c17]", type: "checkbox", ...register("isOpenToOpportunities") }), _jsx("span", { className: "leading-6", children: "Open to opportunities and recruiter outreach" })] })] }) }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 border-t border-[#dacfbf] pt-6", children: [_jsx(Button, { className: "rounded-[4px] bg-[#11161b] px-6 text-white hover:bg-[#1b252d]", disabled: isSubmitting || updateProfileMutation.isPending, size: "lg", type: "submit", children: isSubmitting || updateProfileMutation.isPending
                                                    ? "Saving..."
                                                    : completionPreview.percent === 100
                                                        ? "Complete profile"
                                                        : "Save progress" }), _jsx("p", { className: "text-sm leading-6 text-[#675f54]", children: completionPreview.percent === 100
                                                    ? "All core fields are filled. Saving will open the optional upload step."
                                                    : `${8 - completionPreview.completedFields} core signal${8 - completionPreview.completedFields === 1 ? "" : "s"} still missing.` })] })] })) : (_jsx(AssetUploadStep, { activeCv: activeCv, activeIntroVideo: activeIntroVideo, assetErrorMessage: assetErrorMessage, assetMessage: assetMessage, isContinuing: skipAssetsMutation.isPending, onAssetFileChange: handleAssetFileChange, onBackToProfile: () => setActiveStep("profile"), onContinue: handleContinueFromAssets, uploadingAssetType: uploadingAssetType }))] }) }), _jsx("aside", { className: "bg-[#efe4d2] p-8", children: _jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "What unlocks the demo" }), _jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: "The dashboard becomes the default route as soon as the core profile fields are complete." })] }), _jsx("div", { className: "space-y-1", children: Object.entries(completionFieldLabels).map(([field, label]) => {
                                    const isComplete = !previewMissingSignals.includes(label);
                                    return (_jsxs("div", { className: cn("flex items-center justify-between border-t border-[#dacfbf] py-3 first:border-t-0 transition-transform duration-200 hover:translate-x-1", isComplete ? "text-[#1b1814]" : "text-[#746b5f]"), children: [_jsx("span", { className: "text-sm", children: label }), _jsx("span", { className: cn("text-xs font-semibold uppercase tracking-[0.16em]", isComplete ? "text-[#8c7341]" : "text-[#9c9388]"), children: isComplete ? "Ready" : "Missing" })] }, field));
                                }) }), _jsxs("div", { className: "space-y-2 border-t border-[#dacfbf] pt-5", children: [_jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Current state" }), _jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: missingSignalCount === 0
                                            ? "Your profile already has the baseline information needed for the demo dashboard."
                                            : `Right now ${missingSignalCount} core signal${missingSignalCount === 1 ? "" : "s"} are still missing from the saved profile.` })] })] }) })] })) }));
}
function AssetUploadStep({ activeCv, activeIntroVideo, assetErrorMessage, assetMessage, isContinuing, onAssetFileChange, onBackToProfile, onContinue, uploadingAssetType, }) {
    const hasAnyAsset = Boolean(activeCv || activeIntroVideo);
    return (_jsxs("section", { className: "space-y-8", children: [_jsxs("div", { className: "space-y-3", children: [_jsx("p", { className: "text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[#8c7341]", children: "Optional candidate assets" }), _jsx("p", { className: "max-w-2xl text-sm leading-7 text-[#675f54]", children: "Save the files as private storage objects and keep only metadata in the application database. Candidates can skip this step and return later from the dashboard." })] }), assetMessage ? (_jsx("p", { className: "border border-[#d6c18a] bg-[#f7e7ba] px-4 py-3 text-sm text-[#5d4310]", children: assetMessage })) : null, assetErrorMessage ? (_jsx("p", { className: "border border-[#d6a39b] bg-[#f7ddd8] px-4 py-3 text-sm text-[#7e2d20]", children: assetErrorMessage })) : null, _jsxs("div", { className: "grid gap-5 lg:grid-cols-2", children: [_jsx(AssetUploadPanel, { asset: activeCv, assetType: "cv", isUploading: uploadingAssetType === "cv", onAssetFileChange: onAssetFileChange }), _jsx(AssetUploadPanel, { asset: activeIntroVideo, assetType: "intro_video", isUploading: uploadingAssetType === "intro_video", onAssetFileChange: onAssetFileChange })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-4 border-t border-[#dacfbf] pt-6", children: [_jsx(Button, { className: "rounded-[4px] bg-[#11161b] px-6 text-white hover:bg-[#1b252d]", disabled: isContinuing, onClick: onContinue, size: "lg", type: "button", children: isContinuing ? "Saving..." : hasAnyAsset ? "Continue to dashboard" : "Skip for now" }), _jsx(Button, { className: "rounded-[4px] border-[#c8bda9] px-5 text-[#211d18] hover:bg-[#efe4d2]", onClick: onBackToProfile, type: "button", variant: "outline", children: "Edit profile basics" })] })] }));
}
function AssetUploadPanel({ asset, assetType, isUploading, onAssetFileChange, }) {
    const isCv = assetType === "cv";
    const inputId = `candidate-${assetType}-upload`;
    const accept = isCv
        ? ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : "video/mp4,video/quicktime,video/webm";
    return (_jsxs("div", { className: "border border-[#dacfbf] bg-white p-5", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsx("div", { className: "flex size-10 shrink-0 items-center justify-center bg-[#f7e7ba] text-[#8c7341]", children: isCv ? _jsx(FileText, { className: "size-5" }) : _jsx(Video, { className: "size-5" }) }), _jsxs("div", { className: "min-w-0 space-y-1", children: [_jsx("p", { className: "text-base font-semibold text-[#211d18]", children: isCv ? "CV" : "Intro video" }), _jsx("p", { className: "text-sm leading-6 text-[#675f54]", children: isCv ? "PDF, DOC, or DOCX up to 10MB." : "MP4, MOV, or WebM up to 250MB." })] })] }), _jsx("div", { className: "mt-5 min-h-[104px] border-t border-[#dacfbf] pt-4", children: asset ? (_jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm font-semibold text-[#1f4d36]", children: [_jsx(CheckCircle2, { className: "size-4" }), _jsx("span", { children: "Uploaded" })] }), _jsx("p", { className: "break-words text-sm leading-6 text-[#211d18]", children: asset.originalFileName }), _jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.16em] text-[#8c7341]", children: formatFileSize(asset.sizeBytes) })] })) : (_jsx("p", { className: "text-sm leading-7 text-[#675f54]", children: isCv
                        ? "Add the document recruiters will review after the first profile scan."
                        : "Add a short personal intro when you want more context beyond the written profile." })) }), _jsxs("div", { className: "mt-5", children: [_jsx("input", { accept: accept, className: "sr-only", disabled: isUploading, id: inputId, onChange: (event) => onAssetFileChange(assetType, event), type: "file" }), _jsxs("label", { className: cn("inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#11161b] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1b252d]", isUploading && "pointer-events-none opacity-60"), htmlFor: inputId, children: [_jsx(Upload, { className: "size-4" }), isUploading ? "Uploading..." : asset ? `Replace ${isCv ? "CV" : "video"}` : `Upload ${isCv ? "CV" : "video"}`] })] })] }));
}
function getActiveAsset(assets, assetType) {
    return assets.find((asset) => asset.assetType === assetType && asset.isActive) ?? null;
}
function formatFileSize(sizeBytes) {
    if (sizeBytes >= 1024 * 1024) {
        return `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;
    }
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}
