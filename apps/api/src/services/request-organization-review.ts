import { and, eq } from "drizzle-orm";

import { type DatabaseTransaction, withDatabaseTransaction } from "../db/client";
import { auditLogs, notifications, organizationMemberships, organizationReviewEvents, organizations } from "../db/schema";

type RequestOrganizationReviewInput = {
  organizationId: number;
  requesterUserId: string;
  note?: string;
};

export type RequestOrganizationReviewResult = {
  organization: {
    id: number;
    name: string;
    recruiterStatus: "pending_review";
  };
  request: {
    requesterUserId: string;
    fromStatus: "rejected";
    toStatus: "pending_review";
    note: string | null;
  };
  notificationsCreated: number;
};

export class OrganizationReviewRequestNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrganizationReviewRequestNotFoundError";
  }
}

export class OrganizationReviewRequestForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrganizationReviewRequestForbiddenError";
  }
}

export class OrganizationReviewRequestConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrganizationReviewRequestConflictError";
  }
}

async function getOrganizationForRequest(tx: DatabaseTransaction, organizationId: number) {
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
    throw new OrganizationReviewRequestNotFoundError(`Organization ${organizationId} was not found.`);
  }

  return organization;
}

async function assertOwnerMembership(tx: DatabaseTransaction, organizationId: number, userId: string) {
  const [userMembership] = await tx
    .select({
      role: organizationMemberships.role,
    })
    .from(organizationMemberships)
    .where(and(eq(organizationMemberships.organizationId, organizationId), eq(organizationMemberships.userId, userId)))
    .limit(1);

  if (!userMembership) {
    throw new OrganizationReviewRequestForbiddenError("You do not belong to this recruiter organization.");
  }

  if (userMembership.role !== "owner") {
    throw new OrganizationReviewRequestForbiddenError("Only organization owners can request another recruiter review.");
  }
}

async function insertNotifications(tx: DatabaseTransaction, organizationId: number, organizationName: string, note?: string) {
  const membershipRows = await tx
    .select({
      userId: organizationMemberships.userId,
    })
    .from(organizationMemberships)
    .where(eq(organizationMemberships.organizationId, organizationId));

  if (membershipRows.length === 0) {
    return 0;
  }

  const body = note
    ? `${organizationName} has been submitted for review again. Recruiter note: ${note}`
    : `${organizationName} has been submitted for review again and is waiting for an updated admin decision.`;

  await tx.insert(notifications).values(
    membershipRows.map((membershipRow) => ({
      userId: membershipRow.userId,
      type: "recruiter_review_update" as const,
      title: "Recruiter organization submitted for review again",
      body,
      resourceType: "organization",
      resourceIdentifier: String(organizationId),
    })),
  );

  return membershipRows.length;
}

export async function requestOrganizationReview(
  input: RequestOrganizationReviewInput,
): Promise<RequestOrganizationReviewResult> {
  return withDatabaseTransaction(async (tx) => {
    const organization = await getOrganizationForRequest(tx, input.organizationId);
    const note = input.note?.trim() ? input.note.trim() : undefined;

    await assertOwnerMembership(tx, input.organizationId, input.requesterUserId);

    if (organization.recruiterStatus !== "rejected") {
      throw new OrganizationReviewRequestConflictError(
        `This recruiter organization is currently ${organization.recruiterStatus} and cannot be resubmitted for review.`,
      );
    }

    const [updatedOrganization] = await tx
      .update(organizations)
      .set({
        recruiterStatus: "pending_review",
      })
      .where(eq(organizations.id, input.organizationId))
      .returning({
        id: organizations.id,
        name: organizations.name,
        recruiterStatus: organizations.recruiterStatus,
      });

    if (!updatedOrganization) {
      throw new OrganizationReviewRequestNotFoundError(`Organization ${input.organizationId} was not found.`);
    }

    await tx.insert(organizationReviewEvents).values({
      organizationId: input.organizationId,
      reviewerUserId: null,
      fromStatus: "rejected",
      toStatus: "pending_review",
      note: note ?? null,
    });

    await tx.insert(auditLogs).values({
      actorUserId: input.requesterUserId,
      action: "organization.review_requested",
      entityType: "organization",
      entityIdentifier: String(input.organizationId),
      metadata: {
        fromStatus: "rejected",
        toStatus: "pending_review",
        note: note ?? null,
      },
    });

    const notificationsCreated = await insertNotifications(tx, input.organizationId, updatedOrganization.name, note);

    return {
      organization: {
        id: updatedOrganization.id,
        name: updatedOrganization.name,
        recruiterStatus: "pending_review",
      },
      request: {
        requesterUserId: input.requesterUserId,
        fromStatus: "rejected",
        toStatus: "pending_review",
        note: note ?? null,
      },
      notificationsCreated,
    };
  });
}
