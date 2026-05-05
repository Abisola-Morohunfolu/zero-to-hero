import { eq } from "drizzle-orm";

import { type DatabaseTransaction, withDatabaseTransaction } from "../db/client";
import { auditLogs, notifications, organizationMemberships, organizationReviewEvents, organizations } from "../db/schema";
import type { RecruiterStatus } from "../types/auth";

type ReviewOrganizationInput = {
  organizationId: number;
  reviewerUserId: string;
  recruiterStatus: RecruiterStatus;
  note?: string;
};

type ReviewNotificationCopy = {
  title: string;
  body: string;
};

export type ReviewOrganizationResult = {
  organization: {
    id: number;
    name: string;
    recruiterStatus: RecruiterStatus;
  };
  review: {
    reviewerUserId: string;
    fromStatus: RecruiterStatus;
    toStatus: RecruiterStatus;
    note: string | null;
    changed: boolean;
  };
  notificationsCreated: number;
};

export class OrganizationReviewNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrganizationReviewNotFoundError";
  }
}

function getNotificationCopy(status: RecruiterStatus, organizationName: string, note?: string): ReviewNotificationCopy {
  switch (status) {
    case "approved":
      return {
        title: "Recruiter organization approved",
        body: `${organizationName} has been approved. Recruiter dashboard access is now available.`,
      };
    case "rejected":
      return {
        title: "Recruiter organization needs changes",
        body: note
          ? `${organizationName} was rejected. Admin note: ${note}`
          : `${organizationName} was rejected. An admin will need updated details before approval can continue.`,
      };
    case "pending_review":
    default:
      return {
        title: "Recruiter organization back in review",
        body: `${organizationName} is pending internal review again. You'll receive another update once a decision is made.`,
      };
  }
}

async function getOrganizationForReview(tx: DatabaseTransaction, organizationId: number) {
  const [organization] = await tx
    .select({
      id: organizations.id,
      name: organizations.name,
      recruiterStatus: organizations.recruiterStatus,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)
    .for("update");

  if (!organization) {
    throw new OrganizationReviewNotFoundError(`Organization ${organizationId} was not found.`);
  }

  return organization;
}

async function insertNotifications(
  tx: DatabaseTransaction,
  organizationId: number,
  recruiterStatus: RecruiterStatus,
  organizationName: string,
  note?: string,
) {
  const copy = getNotificationCopy(recruiterStatus, organizationName, note);
  const membershipRows = await tx
    .select({
      userId: organizationMemberships.userId,
    })
    .from(organizationMemberships)
    .where(eq(organizationMemberships.organizationId, organizationId));

  if (membershipRows.length === 0) {
    return 0;
  }

  await tx.insert(notifications).values(
    membershipRows.map((membershipRow) => ({
      userId: membershipRow.userId,
      type: "recruiter_review_update" as const,
      title: copy.title,
      body: copy.body,
      resourceType: "organization",
      resourceIdentifier: String(organizationId),
    })),
  );

  return membershipRows.length;
}

export async function reviewOrganization(input: ReviewOrganizationInput): Promise<ReviewOrganizationResult> {
  return withDatabaseTransaction(async (tx) => {
    const organization = await getOrganizationForReview(tx, input.organizationId);
    const note = input.note?.trim() ? input.note.trim() : undefined;

    if (organization.recruiterStatus === input.recruiterStatus) {
      return {
        organization: {
          id: organization.id,
          name: organization.name,
          recruiterStatus: organization.recruiterStatus,
        },
        review: {
          reviewerUserId: input.reviewerUserId,
          fromStatus: organization.recruiterStatus,
          toStatus: input.recruiterStatus,
          note: note ?? null,
          changed: false,
        },
        notificationsCreated: 0,
      };
    }

    const [updatedOrganization] = await tx
      .update(organizations)
      .set({
        recruiterStatus: input.recruiterStatus,
      })
      .where(eq(organizations.id, input.organizationId))
      .returning({
        id: organizations.id,
        name: organizations.name,
        recruiterStatus: organizations.recruiterStatus,
      });

    if (!updatedOrganization) {
      throw new OrganizationReviewNotFoundError(`Organization ${input.organizationId} was not found.`);
    }

    await tx.insert(organizationReviewEvents).values({
      organizationId: input.organizationId,
      reviewerUserId: input.reviewerUserId,
      fromStatus: organization.recruiterStatus,
      toStatus: input.recruiterStatus,
      note: note ?? null,
    });

    await tx.insert(auditLogs).values({
      actorUserId: input.reviewerUserId,
      action: "organization.recruiter_status_updated",
      entityType: "organization",
      entityIdentifier: String(input.organizationId),
      metadata: {
        fromStatus: organization.recruiterStatus,
        toStatus: input.recruiterStatus,
        note: note ?? null,
      },
    });

    const notificationsCreated = await insertNotifications(
      tx,
      input.organizationId,
      input.recruiterStatus,
      updatedOrganization.name,
      note,
    );

    return {
      organization: {
        id: updatedOrganization.id,
        name: updatedOrganization.name,
        recruiterStatus: updatedOrganization.recruiterStatus,
      },
      review: {
        reviewerUserId: input.reviewerUserId,
        fromStatus: organization.recruiterStatus,
        toStatus: input.recruiterStatus,
        note: note ?? null,
        changed: true,
      },
      notificationsCreated,
    };
  });
}
