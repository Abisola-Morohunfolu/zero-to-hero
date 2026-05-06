import { eq } from "drizzle-orm";

import type { DatabaseExecutor } from "../db/client";
import { withDatabaseTransaction } from "../db/client";
import { candidateProfiles } from "../db/schema";
import type {
  CareerStage,
  ProfileOnboardingStatus,
  ProfileVisibility,
  VerificationStatus,
  WorkAuthorizationStatus,
} from "../types/candidate";

const PROFILE_COMPLETION_FIELDS = [
  "firstName",
  "lastName",
  "headline",
  "bio",
  "currentCity",
  "targetRole",
  "workAuthorizationStatus",
  "careerStage",
] as const;

type CompletionField = (typeof PROFILE_COMPLETION_FIELDS)[number];

type CandidateProfileRow = {
  id: number;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  headline: string | null;
  bio: string | null;
  currentCity: string | null;
  targetRole: string | null;
  workAuthorizationStatus: WorkAuthorizationStatus | null;
  careerStage: CareerStage | null;
  onboardingStatus: ProfileOnboardingStatus;
  visibility: ProfileVisibility;
  profileCompletionPercent: number;
  readinessScore: number;
  isOpenToOpportunities: boolean;
  verificationStatus: VerificationStatus;
};

export type CandidateProfile = Omit<CandidateProfileRow, "userId">;

export type CandidateProfileUpdateInput = {
  firstName?: string | null;
  lastName?: string | null;
  headline?: string | null;
  bio?: string | null;
  currentCity?: string | null;
  targetRole?: string | null;
  workAuthorizationStatus?: WorkAuthorizationStatus | null;
  careerStage?: CareerStage | null;
  visibility?: ProfileVisibility;
  isOpenToOpportunities?: boolean;
};

type EnsureCandidateProfileInput = {
  userId: string;
  userMetadata?: Record<string, unknown>;
};

type CandidateProfileUpsertState = {
  firstName: string | null;
  lastName: string | null;
  headline: string | null;
  bio: string | null;
  currentCity: string | null;
  targetRole: string | null;
  workAuthorizationStatus: WorkAuthorizationStatus | null;
  careerStage: CareerStage | null;
  visibility: ProfileVisibility;
  isOpenToOpportunities: boolean;
};

function readOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildCandidateProfileSelect() {
  return {
    id: candidateProfiles.id,
    userId: candidateProfiles.userId,
    firstName: candidateProfiles.firstName,
    lastName: candidateProfiles.lastName,
    headline: candidateProfiles.headline,
    bio: candidateProfiles.bio,
    currentCity: candidateProfiles.currentCity,
    targetRole: candidateProfiles.targetRole,
    workAuthorizationStatus: candidateProfiles.workAuthorizationStatus,
    careerStage: candidateProfiles.careerStage,
    onboardingStatus: candidateProfiles.onboardingStatus,
    visibility: candidateProfiles.visibility,
    profileCompletionPercent: candidateProfiles.profileCompletionPercent,
    readinessScore: candidateProfiles.readinessScore,
    isOpenToOpportunities: candidateProfiles.isOpenToOpportunities,
    verificationStatus: candidateProfiles.verificationStatus,
  };
}

function resolveFirstName(userMetadata: Record<string, unknown> | undefined) {
  return readOptionalString(userMetadata?.first_name) ?? readOptionalString(userMetadata?.given_name);
}

function resolveLastName(userMetadata: Record<string, unknown> | undefined) {
  return readOptionalString(userMetadata?.last_name) ?? readOptionalString(userMetadata?.family_name);
}

function hasValue(value: CandidateProfileUpsertState[CompletionField]) {
  return typeof value === "string" ? value.trim().length > 0 : value !== null;
}

function calculateCompletionMetrics(state: CandidateProfileUpsertState) {
  const completedFields = PROFILE_COMPLETION_FIELDS.filter((field) => hasValue(state[field])).length;
  const profileCompletionPercent = Math.round((completedFields / PROFILE_COMPLETION_FIELDS.length) * 100);
  const onboardingStatus: ProfileOnboardingStatus =
    completedFields === 0 ? "not_started" : completedFields === PROFILE_COMPLETION_FIELDS.length ? "completed" : "in_progress";

  return {
    onboardingStatus,
    profileCompletionPercent,
    readinessScore: profileCompletionPercent,
  };
}

function toCandidateProfile(row: CandidateProfileRow): CandidateProfile {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    headline: row.headline,
    bio: row.bio,
    currentCity: row.currentCity,
    targetRole: row.targetRole,
    workAuthorizationStatus: row.workAuthorizationStatus,
    careerStage: row.careerStage,
    onboardingStatus: row.onboardingStatus,
    visibility: row.visibility,
    profileCompletionPercent: row.profileCompletionPercent,
    readinessScore: row.readinessScore,
    isOpenToOpportunities: row.isOpenToOpportunities,
    verificationStatus: row.verificationStatus,
  };
}

async function selectCandidateProfile(executor: DatabaseExecutor, userId: string) {
  const [profile] = await executor
    .select(buildCandidateProfileSelect())
    .from(candidateProfiles)
    .where(eq(candidateProfiles.userId, userId))
    .limit(1);

  return profile ?? null;
}

async function ensureCandidateProfileRow(
  executor: DatabaseExecutor,
  input: EnsureCandidateProfileInput,
): Promise<CandidateProfileRow> {
  const existingProfile = await selectCandidateProfile(executor, input.userId);

  if (existingProfile) {
    return existingProfile;
  }

  const [createdProfile] = await executor
    .insert(candidateProfiles)
    .values({
      userId: input.userId,
      firstName: resolveFirstName(input.userMetadata),
      lastName: resolveLastName(input.userMetadata),
    })
    .returning(buildCandidateProfileSelect());

  if (!createdProfile) {
    throw new Error("Failed to create candidate profile.");
  }

  return createdProfile;
}

export async function getCandidateProfileByUserId(
  input: EnsureCandidateProfileInput,
): Promise<CandidateProfile> {
  return withDatabaseTransaction(async (tx) => {
    const profile = await ensureCandidateProfileRow(tx, input);
    return toCandidateProfile(profile);
  });
}

export async function updateCandidateProfileByUserId(
  input: EnsureCandidateProfileInput & CandidateProfileUpdateInput,
): Promise<CandidateProfile> {
  return withDatabaseTransaction(async (tx) => {
    const currentProfile = await ensureCandidateProfileRow(tx, input);
    const nextState: CandidateProfileUpsertState = {
      firstName: input.firstName !== undefined ? input.firstName : currentProfile.firstName,
      lastName: input.lastName !== undefined ? input.lastName : currentProfile.lastName,
      headline: input.headline !== undefined ? input.headline : currentProfile.headline,
      bio: input.bio !== undefined ? input.bio : currentProfile.bio,
      currentCity: input.currentCity !== undefined ? input.currentCity : currentProfile.currentCity,
      targetRole: input.targetRole !== undefined ? input.targetRole : currentProfile.targetRole,
      workAuthorizationStatus:
        input.workAuthorizationStatus !== undefined ? input.workAuthorizationStatus : currentProfile.workAuthorizationStatus,
      careerStage: input.careerStage !== undefined ? input.careerStage : currentProfile.careerStage,
      visibility: input.visibility ?? currentProfile.visibility,
      isOpenToOpportunities:
        input.isOpenToOpportunities !== undefined
          ? input.isOpenToOpportunities
          : currentProfile.isOpenToOpportunities,
    };
    const completionMetrics = calculateCompletionMetrics(nextState);

    const [updatedProfile] = await tx
      .update(candidateProfiles)
      .set({
        firstName: nextState.firstName,
        lastName: nextState.lastName,
        headline: nextState.headline,
        bio: nextState.bio,
        currentCity: nextState.currentCity,
        targetRole: nextState.targetRole,
        workAuthorizationStatus: nextState.workAuthorizationStatus,
        careerStage: nextState.careerStage,
        visibility: nextState.visibility,
        isOpenToOpportunities: nextState.isOpenToOpportunities,
        onboardingStatus: completionMetrics.onboardingStatus,
        profileCompletionPercent: completionMetrics.profileCompletionPercent,
        readinessScore: completionMetrics.readinessScore,
      })
      .where(eq(candidateProfiles.userId, input.userId))
      .returning(buildCandidateProfileSelect());

    if (!updatedProfile) {
      throw new Error("Failed to update candidate profile.");
    }

    return toCandidateProfile(updatedProfile);
  });
}
