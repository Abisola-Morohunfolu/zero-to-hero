import { asc, desc, eq, inArray } from "drizzle-orm";

import type { DatabaseExecutor } from "./client";
import {
  candidateProfiles,
  organizationMemberships,
  organizationReviewEvents,
  organizations,
  recruiterProfiles,
  userRoles,
} from "./schema";
import type { AccountStatus, AppRole, OrganizationRole, RecruiterStatus } from "../types/auth";

export type AppAccessState = {
  platformRole: AppRole | null;
  accountStatus: AccountStatus | null;
};

export type AppUserState = AppAccessState & {
  candidateProfile: {
    id: number;
    onboardingStatus: string;
    visibility: string;
    verificationStatus: string;
  } | null;
  recruiterProfile: {
    id: number;
  } | null;
  organizations: Array<{
    id: number;
    name: string;
    recruiterStatus: RecruiterStatus;
    membershipRole: OrganizationRole;
    latestReview: {
      reviewerUserId: string | null;
      fromStatus: RecruiterStatus | null;
      toStatus: RecruiterStatus;
      note: string | null;
      createdAt: Date;
    } | null;
  }>;
};

export async function getAppAccessStateByUserId(
  executor: DatabaseExecutor,
  userId: string,
): Promise<AppAccessState> {
  const [row] = await executor
    .select({
      role: userRoles.role,
      accountStatus: userRoles.accountStatus,
    })
    .from(userRoles)
    .where(eq(userRoles.userId, userId))
    .limit(1);

  return {
    platformRole: row?.role ?? null,
    accountStatus: row?.accountStatus ?? null,
  };
}

export async function getAppUserStateByUserId(
  executor: DatabaseExecutor,
  userId: string,
): Promise<AppUserState> {
  const accessState = await getAppAccessStateByUserId(executor, userId);

  const [candidateProfileResult, recruiterProfileResult, organizationMembershipsResult] = await Promise.all([
    executor
      .select({
        id: candidateProfiles.id,
        onboardingStatus: candidateProfiles.onboardingStatus,
        visibility: candidateProfiles.visibility,
        verificationStatus: candidateProfiles.verificationStatus,
      })
      .from(candidateProfiles)
      .where(eq(candidateProfiles.userId, userId))
      .limit(1),
    executor
      .select({
        id: recruiterProfiles.id,
      })
      .from(recruiterProfiles)
      .where(eq(recruiterProfiles.userId, userId))
      .limit(1),
    executor
      .select({
        id: organizations.id,
        name: organizations.name,
        recruiterStatus: organizations.recruiterStatus,
        membershipRole: organizationMemberships.role,
      })
      .from(organizationMemberships)
      .innerJoin(organizations, eq(organizations.id, organizationMemberships.organizationId))
      .where(eq(organizationMemberships.userId, userId))
      .orderBy(asc(organizationMemberships.id)),
  ]);

  const candidateProfileRow = candidateProfileResult[0];
  const recruiterProfileRow = recruiterProfileResult[0];
  const organizationIds = organizationMembershipsResult.map((row) => row.id);
  const organizationReviewRows =
    organizationIds.length === 0
      ? []
      : await executor
          .select({
            organizationId: organizationReviewEvents.organizationId,
            reviewerUserId: organizationReviewEvents.reviewerUserId,
            fromStatus: organizationReviewEvents.fromStatus,
            toStatus: organizationReviewEvents.toStatus,
            note: organizationReviewEvents.note,
            createdAt: organizationReviewEvents.createdAt,
          })
          .from(organizationReviewEvents)
          .where(inArray(organizationReviewEvents.organizationId, organizationIds))
          .orderBy(desc(organizationReviewEvents.createdAt), desc(organizationReviewEvents.id));

  const latestReviewByOrganizationId = new Map<
    number,
    {
      reviewerUserId: string | null;
      fromStatus: RecruiterStatus | null;
      toStatus: RecruiterStatus;
      note: string | null;
      createdAt: Date;
    }
  >();

  for (const organizationReviewRow of organizationReviewRows) {
    if (latestReviewByOrganizationId.has(organizationReviewRow.organizationId)) {
      continue;
    }

    latestReviewByOrganizationId.set(organizationReviewRow.organizationId, {
      reviewerUserId: organizationReviewRow.reviewerUserId,
      fromStatus: organizationReviewRow.fromStatus,
      toStatus: organizationReviewRow.toStatus,
      note: organizationReviewRow.note,
      createdAt: organizationReviewRow.createdAt,
    });
  }

  return {
    ...accessState,
    candidateProfile: candidateProfileRow
      ? {
          id: candidateProfileRow.id,
          onboardingStatus: candidateProfileRow.onboardingStatus,
          visibility: candidateProfileRow.visibility,
          verificationStatus: candidateProfileRow.verificationStatus,
        }
      : null,
    recruiterProfile: recruiterProfileRow
      ? {
          id: recruiterProfileRow.id,
        }
      : null,
    organizations: organizationMembershipsResult.map((row) => ({
      id: row.id,
      name: row.name,
      recruiterStatus: row.recruiterStatus,
      membershipRole: row.membershipRole,
      latestReview: latestReviewByOrganizationId.get(row.id) ?? null,
    })),
  };
}
