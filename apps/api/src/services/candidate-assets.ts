import { randomUUID } from "node:crypto";

import { and, desc, eq } from "drizzle-orm";

import type { DatabaseExecutor } from "../db/client";
import { withDatabaseTransaction } from "../db/client";
import { candidateOnboardingSteps, candidateProfileAssets } from "../db/schema";
import { getSupabaseAdminClient } from "../lib/supabase";
import type {
  CandidateAssetStatus,
  CandidateAssetType,
  CandidateOnboardingStepStatus,
} from "../types/candidate";
import { getCandidateProfileByUserId, type CandidateProfile } from "./candidate-profile";

export const CANDIDATE_ASSET_BUCKET = "candidate-assets";
const PROFILE_ASSETS_STEP_KEY = "profile_assets";

const CANDIDATE_ASSET_RULES: Record<
  CandidateAssetType,
  {
    maxSizeBytes: number;
    allowedMimeTypes: readonly string[];
  }
> = {
  cv: {
    maxSizeBytes: 10 * 1024 * 1024,
    allowedMimeTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
  intro_video: {
    maxSizeBytes: 250 * 1024 * 1024,
    allowedMimeTypes: ["video/mp4", "video/quicktime", "video/webm"],
  },
};

type EnsureCandidateProfileInput = {
  userId: string;
  userMetadata?: Record<string, unknown>;
};

type CandidateAssetRow = {
  id: number;
  candidateProfileId: number;
  assetType: CandidateAssetType;
  bucketName: string;
  storagePath: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  assetStatus: CandidateAssetStatus;
  isActive: boolean;
  uploadedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

type CandidateOnboardingStepRow = {
  status: CandidateOnboardingStepStatus;
  completedAt: Date | null;
  skippedAt: Date | null;
};

export type CandidateProfileAsset = Omit<CandidateAssetRow, "candidateProfileId">;

export type CandidateOnboardingStep = {
  status: CandidateOnboardingStepStatus;
  completedAt: Date | null;
  skippedAt: Date | null;
};

export type CandidateOnboardingStepsSummary = {
  profileAssets: CandidateOnboardingStep;
};

export type CandidateProfileWorkspace = {
  candidateProfile: CandidateProfile;
  candidateAssets: CandidateProfileAsset[];
  candidateOnboardingSteps: CandidateOnboardingStepsSummary;
};

export type CandidateAssetUploadRequest = {
  assetType: CandidateAssetType;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type CandidateAssetRegistrationInput = {
  assetType: CandidateAssetType;
  bucketName: string;
  storagePath: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
};

export class CandidateAssetValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateAssetValidationError";
  }
}

export class CandidateAssetStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateAssetStorageError";
  }
}

function toCandidateAsset(row: CandidateAssetRow): CandidateProfileAsset {
  return {
    id: row.id,
    assetType: row.assetType,
    bucketName: row.bucketName,
    storagePath: row.storagePath,
    originalFileName: row.originalFileName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    assetStatus: row.assetStatus,
    isActive: row.isActive,
    uploadedAt: row.uploadedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toCandidateOnboardingStep(row: CandidateOnboardingStepRow | null): CandidateOnboardingStep {
  return {
    status: row?.status ?? "not_started",
    completedAt: row?.completedAt ?? null,
    skippedAt: row?.skippedAt ?? null,
  };
}

function buildCandidateAssetSelect() {
  return {
    id: candidateProfileAssets.id,
    candidateProfileId: candidateProfileAssets.candidateProfileId,
    assetType: candidateProfileAssets.assetType,
    bucketName: candidateProfileAssets.bucketName,
    storagePath: candidateProfileAssets.storagePath,
    originalFileName: candidateProfileAssets.originalFileName,
    mimeType: candidateProfileAssets.mimeType,
    sizeBytes: candidateProfileAssets.sizeBytes,
    assetStatus: candidateProfileAssets.assetStatus,
    isActive: candidateProfileAssets.isActive,
    uploadedAt: candidateProfileAssets.uploadedAt,
    createdAt: candidateProfileAssets.createdAt,
    updatedAt: candidateProfileAssets.updatedAt,
  };
}

function sanitizeFileName(fileName: string) {
  const trimmed = fileName.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  return trimmed.length > 0 ? trimmed.slice(0, 240) : "candidate-asset";
}

function getFileExtension(fileName: string) {
  const match = sanitizeFileName(fileName).toLowerCase().match(/\.[a-z0-9]{1,12}$/);
  return match ? match[0] : "";
}

function validateAssetFile(input: CandidateAssetUploadRequest) {
  const rules = CANDIDATE_ASSET_RULES[input.assetType];
  const originalFileName = sanitizeFileName(input.fileName);
  const mimeType = input.mimeType.trim().toLowerCase();

  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes <= 0) {
    throw new CandidateAssetValidationError("The uploaded file must have a positive size.");
  }

  if (input.sizeBytes > rules.maxSizeBytes) {
    throw new CandidateAssetValidationError(
      `${input.assetType === "cv" ? "CV" : "Intro video"} files must be ${Math.round(
        rules.maxSizeBytes / 1024 / 1024,
      )}MB or smaller.`,
    );
  }

  if (!rules.allowedMimeTypes.includes(mimeType)) {
    throw new CandidateAssetValidationError("The uploaded file type is not supported for this asset.");
  }

  return {
    originalFileName,
    mimeType,
    sizeBytes: input.sizeBytes,
  };
}

function buildStoragePath(profileId: number, input: CandidateAssetUploadRequest) {
  return `profiles/${profileId}/${input.assetType}/${randomUUID()}${getFileExtension(input.fileName)}`;
}

function buildStoragePathPrefix(profileId: number, assetType: CandidateAssetType) {
  return `profiles/${profileId}/${assetType}/`;
}

async function selectCandidateAssetsByProfileId(executor: DatabaseExecutor, candidateProfileId: number) {
  const rows = await executor
    .select(buildCandidateAssetSelect())
    .from(candidateProfileAssets)
    .where(and(eq(candidateProfileAssets.candidateProfileId, candidateProfileId), eq(candidateProfileAssets.isActive, true)))
    .orderBy(desc(candidateProfileAssets.uploadedAt), desc(candidateProfileAssets.id));

  return rows.map(toCandidateAsset);
}

async function selectProfileAssetsStepByProfileId(executor: DatabaseExecutor, candidateProfileId: number) {
  const [step] = await executor
    .select({
      status: candidateOnboardingSteps.status,
      completedAt: candidateOnboardingSteps.completedAt,
      skippedAt: candidateOnboardingSteps.skippedAt,
    })
    .from(candidateOnboardingSteps)
    .where(
      and(
        eq(candidateOnboardingSteps.candidateProfileId, candidateProfileId),
        eq(candidateOnboardingSteps.stepKey, PROFILE_ASSETS_STEP_KEY),
      ),
    )
    .limit(1);

  return toCandidateOnboardingStep(step ?? null);
}

async function upsertProfileAssetsStep(
  executor: DatabaseExecutor,
  candidateProfileId: number,
  status: Extract<CandidateOnboardingStepStatus, "completed" | "skipped">,
) {
  const now = new Date();

  await executor
    .insert(candidateOnboardingSteps)
    .values({
      candidateProfileId,
      stepKey: PROFILE_ASSETS_STEP_KEY,
      status,
      completedAt: status === "completed" ? now : null,
      skippedAt: status === "skipped" ? now : null,
    })
    .onConflictDoUpdate({
      target: [candidateOnboardingSteps.candidateProfileId, candidateOnboardingSteps.stepKey],
      set: {
        status,
        completedAt: status === "completed" ? now : null,
        skippedAt: status === "skipped" ? now : null,
      },
    });
}

async function buildWorkspace(
  executor: DatabaseExecutor,
  candidateProfile: CandidateProfile,
): Promise<CandidateProfileWorkspace> {
  const candidateAssets = await selectCandidateAssetsByProfileId(executor, candidateProfile.id);
  const profileAssets = await selectProfileAssetsStepByProfileId(executor, candidateProfile.id);

  return {
    candidateProfile,
    candidateAssets,
    candidateOnboardingSteps: {
      profileAssets,
    },
  };
}

export function getCandidateAssetRules(assetType: CandidateAssetType) {
  return CANDIDATE_ASSET_RULES[assetType];
}

export async function getCandidateProfileWorkspaceByUserId(
  input: EnsureCandidateProfileInput,
): Promise<CandidateProfileWorkspace> {
  const candidateProfile = await getCandidateProfileByUserId(input);

  return withDatabaseTransaction((tx) => buildWorkspace(tx, candidateProfile));
}

export async function createCandidateAssetUploadUrlByUserId(
  input: EnsureCandidateProfileInput & CandidateAssetUploadRequest,
) {
  const candidateProfile = await getCandidateProfileByUserId(input);
  const normalizedFile = validateAssetFile(input);
  const storagePath = buildStoragePath(candidateProfile.id, input);
  let adminClient: ReturnType<typeof getSupabaseAdminClient>;

  try {
    adminClient = getSupabaseAdminClient();
  } catch (error) {
    throw new CandidateAssetStorageError(error instanceof Error ? error.message : "Candidate asset storage is not configured.");
  }

  const storage = adminClient.storage.from(CANDIDATE_ASSET_BUCKET);
  const { data, error } = await storage.createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new CandidateAssetStorageError(error?.message ?? "Could not create an upload URL for this asset.");
  }

  return {
    bucketName: CANDIDATE_ASSET_BUCKET,
    storagePath,
    signedUrl: data.signedUrl,
    token: data.token,
    originalFileName: normalizedFile.originalFileName,
    mimeType: normalizedFile.mimeType,
    sizeBytes: normalizedFile.sizeBytes,
    maxSizeBytes: CANDIDATE_ASSET_RULES[input.assetType].maxSizeBytes,
    allowedMimeTypes: CANDIDATE_ASSET_RULES[input.assetType].allowedMimeTypes,
  };
}

export async function registerCandidateAssetByUserId(
  input: EnsureCandidateProfileInput & CandidateAssetRegistrationInput,
): Promise<CandidateProfileWorkspace> {
  const candidateProfile = await getCandidateProfileByUserId(input);
  const normalizedFile = validateAssetFile({
    assetType: input.assetType,
    fileName: input.originalFileName,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
  });

  if (input.bucketName !== CANDIDATE_ASSET_BUCKET) {
    throw new CandidateAssetValidationError("The uploaded asset bucket is not supported.");
  }

  if (!input.storagePath.startsWith(buildStoragePathPrefix(candidateProfile.id, input.assetType))) {
    throw new CandidateAssetValidationError("The uploaded asset path does not belong to this candidate profile.");
  }

  return withDatabaseTransaction(async (tx) => {
    await tx
      .update(candidateProfileAssets)
      .set({
        isActive: false,
      })
      .where(
        and(
          eq(candidateProfileAssets.candidateProfileId, candidateProfile.id),
          eq(candidateProfileAssets.assetType, input.assetType),
          eq(candidateProfileAssets.isActive, true),
        ),
      );

    await tx.insert(candidateProfileAssets).values({
      candidateProfileId: candidateProfile.id,
      assetType: input.assetType,
      bucketName: CANDIDATE_ASSET_BUCKET,
      storagePath: input.storagePath,
      originalFileName: normalizedFile.originalFileName,
      mimeType: normalizedFile.mimeType,
      sizeBytes: normalizedFile.sizeBytes,
      assetStatus: "uploaded",
      isActive: true,
    });

    await upsertProfileAssetsStep(tx, candidateProfile.id, "completed");

    return buildWorkspace(tx, candidateProfile);
  });
}

export async function skipCandidateAssetsStepByUserId(
  input: EnsureCandidateProfileInput,
): Promise<CandidateProfileWorkspace> {
  const candidateProfile = await getCandidateProfileByUserId(input);

  return withDatabaseTransaction(async (tx) => {
    const candidateAssets = await selectCandidateAssetsByProfileId(tx, candidateProfile.id);
    await upsertProfileAssetsStep(tx, candidateProfile.id, candidateAssets.length > 0 ? "completed" : "skipped");

    return buildWorkspace(tx, candidateProfile);
  });
}
