import { bigint, boolean, integer, jsonb, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { ACCOUNT_STATUSES, APP_ROLES, ORGANIZATION_ROLES, RECRUITER_STATUSES } from "../types/auth";
import {
  CAREER_STAGES,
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
const publicSchema = pgSchema("public");

export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const appRoleEnum = publicSchema.enum("app_role", APP_ROLES);
export const accountStatusEnum = publicSchema.enum("account_status", ACCOUNT_STATUSES);
export const recruiterStatusEnum = publicSchema.enum("recruiter_status", RECRUITER_STATUSES);
export const organizationRoleEnum = publicSchema.enum("organization_role", ORGANIZATION_ROLES);
export const profileOnboardingStatusEnum = publicSchema.enum(
  "profile_onboarding_status",
  PROFILE_ONBOARDING_STATUSES,
);
export const profileVisibilityEnum = publicSchema.enum("profile_visibility", PROFILE_VISIBILITIES);
export const workAuthorizationStatusEnum = publicSchema.enum(
  "work_authorization_status",
  WORK_AUTHORIZATION_STATUSES,
);
export const careerStageEnum = publicSchema.enum("career_stage", CAREER_STAGES);
export const verificationStatusEnum = publicSchema.enum("verification_status", VERIFICATION_STATUSES);
export const notificationTypeEnum = publicSchema.enum("notification_type", NOTIFICATION_TYPES);
export const notificationStatusEnum = publicSchema.enum("notification_status", NOTIFICATION_STATUSES);
export const auditActorTypeEnum = publicSchema.enum("audit_actor_type", AUDIT_ACTOR_TYPES);

export const userRoles = publicSchema.table("user_roles", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: appRoleEnum("role").notNull(),
  accountStatus: accountStatusEnum("account_status").notNull().default("active"),
});

export const organizations = publicSchema.table("organizations", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  name: text("name").notNull(),
  recruiterStatus: recruiterStatusEnum("recruiter_status").notNull().default("pending_review"),
  createdByUserId: uuid("created_by_user_id").references(() => authUsers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const organizationMemberships = publicSchema.table("organization_memberships", {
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

export const candidateProfiles = publicSchema.table("candidate_profiles", {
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

export const recruiterProfiles = publicSchema.table("recruiter_profiles", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  firstName: text("first_name"),
  lastName: text("last_name"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
});

export const notifications = publicSchema.table("notifications", {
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

export const organizationReviewEvents = publicSchema.table("organization_review_events", {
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

export const auditLogs = publicSchema.table("audit_logs", {
  id: bigint("id", { mode: "number" }).generatedByDefaultAsIdentity().primaryKey(),
  actorType: auditActorTypeEnum("actor_type").notNull().default("user"),
  actorUserId: uuid("actor_user_id").references(() => authUsers.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityIdentifier: text("entity_identifier").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull(),
});
