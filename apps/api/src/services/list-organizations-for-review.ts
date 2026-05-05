import { asc, desc, eq, inArray } from "drizzle-orm";

import { getDatabase } from "../db/client";
import { organizationMemberships, organizationReviewEvents, organizations, recruiterProfiles } from "../db/schema";
import type { OrganizationRole, RecruiterStatus } from "../types/auth";

type ListOrganizationsForReviewInput = {
  recruiterStatus?: RecruiterStatus;
};

type ReviewQueueOrganization = {
  id: number;
  name: string;
  recruiterStatus: RecruiterStatus;
  createdAt: Date;
  createdByUserId: string | null;
  memberCount: number;
  primaryContact: {
    userId: string;
    firstName: string | null;
    lastName: string | null;
    membershipRole: OrganizationRole;
  } | null;
  latestReview: {
    reviewerUserId: string | null;
    fromStatus: RecruiterStatus | null;
    toStatus: RecruiterStatus;
    note: string | null;
    createdAt: Date;
  } | null;
};

type ReviewQueueResult = {
  recruiterStatusFilter: RecruiterStatus | null;
  organizations: ReviewQueueOrganization[];
};

export async function listOrganizationsForReview(
  input: ListOrganizationsForReviewInput = {},
): Promise<ReviewQueueResult> {
  const db = getDatabase();
  const organizationRows = input.recruiterStatus
    ? await db
        .select({
          id: organizations.id,
          name: organizations.name,
          recruiterStatus: organizations.recruiterStatus,
          createdAt: organizations.createdAt,
          createdByUserId: organizations.createdByUserId,
        })
        .from(organizations)
        .where(eq(organizations.recruiterStatus, input.recruiterStatus))
        .orderBy(asc(organizations.createdAt), asc(organizations.id))
    : await db
        .select({
          id: organizations.id,
          name: organizations.name,
          recruiterStatus: organizations.recruiterStatus,
          createdAt: organizations.createdAt,
          createdByUserId: organizations.createdByUserId,
        })
        .from(organizations)
        .orderBy(asc(organizations.createdAt), asc(organizations.id));

  if (organizationRows.length === 0) {
    return {
      recruiterStatusFilter: input.recruiterStatus ?? null,
      organizations: [],
    };
  }

  const organizationIds = organizationRows.map((organization) => organization.id);

  const [membershipRows, reviewRows] = await Promise.all([
    db
      .select({
        organizationId: organizationMemberships.organizationId,
        userId: organizationMemberships.userId,
        membershipRole: organizationMemberships.role,
        firstName: recruiterProfiles.firstName,
        lastName: recruiterProfiles.lastName,
      })
      .from(organizationMemberships)
      .leftJoin(recruiterProfiles, eq(recruiterProfiles.userId, organizationMemberships.userId))
      .where(inArray(organizationMemberships.organizationId, organizationIds))
      .orderBy(asc(organizationMemberships.organizationId), asc(organizationMemberships.id)),
    db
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
      .orderBy(desc(organizationReviewEvents.createdAt), desc(organizationReviewEvents.id)),
  ]);

  const memberSummariesByOrganizationId = new Map<
    number,
    {
      memberCount: number;
      primaryContact: ReviewQueueOrganization["primaryContact"];
    }
  >();

  for (const membershipRow of membershipRows) {
    const existingSummary = memberSummariesByOrganizationId.get(membershipRow.organizationId) ?? {
      memberCount: 0,
      primaryContact: null,
    };

    const nextSummary = {
      memberCount: existingSummary.memberCount + 1,
      primaryContact: existingSummary.primaryContact,
    };

    const currentContact = {
      userId: membershipRow.userId,
      firstName: membershipRow.firstName,
      lastName: membershipRow.lastName,
      membershipRole: membershipRow.membershipRole,
    };

    if (!nextSummary.primaryContact || membershipRow.membershipRole === "owner") {
      nextSummary.primaryContact = currentContact;
    }

    memberSummariesByOrganizationId.set(membershipRow.organizationId, nextSummary);
  }

  const latestReviewByOrganizationId = new Map<number, ReviewQueueOrganization["latestReview"]>();

  for (const reviewRow of reviewRows) {
    if (latestReviewByOrganizationId.has(reviewRow.organizationId)) {
      continue;
    }

    latestReviewByOrganizationId.set(reviewRow.organizationId, {
      reviewerUserId: reviewRow.reviewerUserId,
      fromStatus: reviewRow.fromStatus,
      toStatus: reviewRow.toStatus,
      note: reviewRow.note,
      createdAt: reviewRow.createdAt,
    });
  }

  return {
    recruiterStatusFilter: input.recruiterStatus ?? null,
    organizations: organizationRows.map((organizationRow) => {
      const memberSummary = memberSummariesByOrganizationId.get(organizationRow.id);

      return {
        id: organizationRow.id,
        name: organizationRow.name,
        recruiterStatus: organizationRow.recruiterStatus,
        createdAt: organizationRow.createdAt,
        createdByUserId: organizationRow.createdByUserId,
        memberCount: memberSummary?.memberCount ?? 0,
        primaryContact: memberSummary?.primaryContact ?? null,
        latestReview: latestReviewByOrganizationId.get(organizationRow.id) ?? null,
      };
    }),
  };
}
