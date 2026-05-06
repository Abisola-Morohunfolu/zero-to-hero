import { bigint, boolean, integer, jsonb, pgEnum, pgSchema, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { ACCOUNT_STATUSES, APP_ROLES, ORGANIZATION_ROLES, RECRUITER_STATUSES } from "../types/auth";
import {
  CAREER_STAGES,
  CANDIDATE_ASSET_STATUSES,
  CANDIDATE_ASSET_TYPES,
  CANDIDATE_ONBOARDING_STEP_KEYS,
  CANDIDATE_ONBOARDING_STEP_STATUSES,
  PROFILE_ONBOARDING_STATUSES,
  PROFILE_VISIBILITIES,
  VERIFICATION_STATUSES,
  WORK_AUTHORIZATION_STATUSES,
} from "../types/candidate";

const NOTIFICATION_TYPES = [
  "system",
  "profile_reminder",
  "application_update",
  "verification_update",
  "recruiter_review_update",
] as const;
const NOTIFICATION_STATUSES = ["unread", "read"] as const;
const AUDIT_ACTOR_TYPES = ["user", "system"] as const;

const authSchema = pgSchema("auth");

export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const appRoleEnum = pgEnum("app_role", APP_ROLES);
export const accountStatusEnum = pgEnum("account_status", ACCOUNT_STATUSES);
export const recruiterStatusEnum = pgEnum("recruiter_status", RECRUITER_STATUSES);
export const organizationRoleEnum = pgEnum("organization_role", ORGANIZATION_ROLES);
export const profileOnboardingStatusEnum = pgEnum("profile_onboarding_status", PROFILE_ONBOARDING_STATUSES);
export const profileVisibilityEnum = pgEnum("profile_visibility", PROFILE_VISIBILITIES);
export const workAuthorizationStatusEnum = pgEnum("work_authorization_status", WORK_AUTHORIZATION_STATUSES);
export const careerStageEnum = pgEnum("career_stage", CAREER_STAGES);
export const verificationStatusEnum = pgEnum("verification_status", VERIFICATION_STATUSES);
export const candidateProfileAssetTypeEnum = pgEnum("candidate_profile_asset_type", CANDIDATE_ASSET_TYPES);
export const candidateAssetStatusEnum = pgEnum("candidate_asset_status", CANDIDATE_ASSET_STATUSES);
export const candidateOnboardingStepKeyEnum = pgEnum("candidate_onboarding_step_key", CANDIDATE_ONBOARDING_STEP_KEYS);
export const candidateOnboardingStepStatusEnum = pgEnum(
  "candidate_onboarding_step_status",
  CANDIDATE_ONBOARDING_STEP_STATUSES,
);
export const notificationTypeEnum = pgEnum("notification_type", NOTIFICATION_TYPES);
export const notificationStatusEnum = pgEnum("notification_status", NOTIFICATION_STATUSES);
export const auditActorTypeEnum = pgEnum("audit_actor_type", AUDIT_ACTOR_TYPES);

export const userRoles = pgTable("user_roles", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: appRoleEnum("role").notNull(),
  accountStatus: accountStatusEnum("account_status").notNull().default("active"),
});

export const organizations = pgTable("organizations", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull(),
  recruiterStatus: recruiterStatusEnum("recruiter_status").notNull().default("pending_review"),
  createdByUserId: uuid("created_by_user_id").references(() => authUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const organizationMemberships = pgTable("organization_memberships", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  organizationId: bigint("organization_id", { mode: "number" })
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: organizationRoleEnum("role").notNull().default("owner"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const candidateProfiles = pgTable("candidate_profiles", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  firstName: text("first_name"),
  lastName: text("last_name"),
  headline: text("headline"),
  bio: text("bio"),
  currentCity: text("current_city"),
  targetRole: text("target_role"),
  workAuthorizationStatus: workAuthorizationStatusEnum("work_authorization_status"),
  careerStage: careerStageEnum("career_stage"),
  onboardingStatus: profileOnboardingStatusEnum("onboarding_status").notNull().default("not_started"),
  visibility: profileVisibilityEnum("visibility").notNull().default("private"),
  profileCompletionPercent: integer("profile_completion_percent").notNull().default(0),
  readinessScore: integer("readiness_score").notNull().default(0),
  isOpenToOpportunities: boolean("is_open_to_opportunities").notNull().default(true),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("not_started"),
});

export const candidateProfileAssets = pgTable("candidate_profile_assets", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  candidateProfileId: bigint("candidate_profile_id", { mode: "number" })
    .notNull()
    .references(() => candidateProfiles.id, { onDelete: "cascade" }),
  assetType: candidateProfileAssetTypeEnum("asset_type").notNull(),
  bucketName: text("bucket_name").notNull().default("candidate-assets"),
  storagePath: text("storage_path").notNull(),
  originalFileName: text("original_file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  assetStatus: candidateAssetStatusEnum("asset_status").notNull().default("uploaded"),
  isActive: boolean("is_active").notNull().default(true),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const candidateOnboardingSteps = pgTable("candidate_onboarding_steps", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  candidateProfileId: bigint("candidate_profile_id", { mode: "number" })
    .notNull()
    .references(() => candidateProfiles.id, { onDelete: "cascade" }),
  stepKey: candidateOnboardingStepKeyEnum("step_key").notNull(),
  status: candidateOnboardingStepStatusEnum("status").notNull().default("not_started"),
  completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
  skippedAt: timestamp("skipped_at", { withTimezone: true, mode: "date" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const recruiterProfiles = pgTable("recruiter_profiles", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  firstName: text("first_name"),
  lastName: text("last_name"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  type: notificationTypeEnum("type").notNull(),
  status: notificationStatusEnum("status").notNull().default("unread"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  resourceType: text("resource_type"),
  resourceIdentifier: text("resource_identifier"),
});

export const organizationReviewEvents = pgTable("organization_review_events", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  organizationId: bigint("organization_id", { mode: "number" })
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  reviewerUserId: uuid("reviewer_user_id").references(() => authUsers.id, { onDelete: "set null" }),
  fromStatus: recruiterStatusEnum("from_status"),
  toStatus: recruiterStatusEnum("to_status").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  actorType: auditActorTypeEnum("actor_type").notNull().default("user"),
  actorUserId: uuid("actor_user_id").references(() => authUsers.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityIdentifier: text("entity_identifier").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull(),
});
