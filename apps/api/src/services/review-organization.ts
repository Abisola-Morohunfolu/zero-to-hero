import type { PoolClient } from "pg";

import { withDatabaseTransaction } from "../db/client";
import type { RecruiterStatus } from "../types/auth";

type ReviewOrganizationInput = {
  organizationId: number;
  reviewerUserId: string;
  recruiterStatus: RecruiterStatus;
  note?: string;
};

type OrganizationRow = {
  id: number;
  name: string;
  recruiter_status: RecruiterStatus;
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

async function getOrganizationForReview(client: PoolClient, organizationId: number) {
  const result = await client.query<OrganizationRow>(
    `
      select id, name, recruiter_status
      from public.organizations
      where id = $1
      limit 1
      for update
    `,
    [organizationId],
  );

  const organization = result.rows[0];

  if (!organization) {
    throw new OrganizationReviewNotFoundError(`Organization ${organizationId} was not found.`);
  }

  return organization;
}

async function insertNotifications(
  client: PoolClient,
  organizationId: number,
  recruiterStatus: RecruiterStatus,
  organizationName: string,
  note?: string,
) {
  const copy = getNotificationCopy(recruiterStatus, organizationName, note);

  const result = await client.query(
    `
      insert into public.notifications (
        user_id,
        type,
        title,
        body,
        resource_type,
        resource_identifier
      )
      select
        organization_memberships.user_id,
        'recruiter_review_update',
        $2,
        $3,
        'organization',
        $4
      from public.organization_memberships
      where organization_memberships.organization_id = $1
    `,
    [organizationId, copy.title, copy.body, String(organizationId)],
  );

  return result.rowCount ?? 0;
}

export async function reviewOrganization(input: ReviewOrganizationInput): Promise<ReviewOrganizationResult> {
  return withDatabaseTransaction(async (client) => {
    const organization = await getOrganizationForReview(client, input.organizationId);
    const note = input.note?.trim() ? input.note.trim() : undefined;

    if (organization.recruiter_status === input.recruiterStatus) {
      return {
        organization: {
          id: organization.id,
          name: organization.name,
          recruiterStatus: organization.recruiter_status,
        },
        review: {
          reviewerUserId: input.reviewerUserId,
          fromStatus: organization.recruiter_status,
          toStatus: input.recruiterStatus,
          note: note ?? null,
          changed: false,
        },
        notificationsCreated: 0,
      };
    }

    const updatedOrganizationResult = await client.query<OrganizationRow>(
      `
        update public.organizations
        set recruiter_status = $2
        where id = $1
        returning id, name, recruiter_status
      `,
      [input.organizationId, input.recruiterStatus],
    );

    const updatedOrganization = updatedOrganizationResult.rows[0];

    if (!updatedOrganization) {
      throw new OrganizationReviewNotFoundError(`Organization ${input.organizationId} was not found.`);
    }

    await client.query(
      `
        insert into public.organization_review_events (
          organization_id,
          reviewer_user_id,
          from_status,
          to_status,
          note
        )
        values ($1, $2, $3, $4, $5)
      `,
      [
        input.organizationId,
        input.reviewerUserId,
        organization.recruiter_status,
        input.recruiterStatus,
        note ?? null,
      ],
    );

    await client.query(
      `
        insert into public.audit_logs (
          actor_user_id,
          action,
          entity_type,
          entity_identifier,
          metadata
        )
        values (
          $1,
          'organization.recruiter_status_updated',
          'organization',
          $2,
          jsonb_build_object(
            'fromStatus', $3,
            'toStatus', $4,
            'note', $5
          )
        )
      `,
      [
        input.reviewerUserId,
        String(input.organizationId),
        organization.recruiter_status,
        input.recruiterStatus,
        note ?? null,
      ],
    );

    const notificationsCreated = await insertNotifications(
      client,
      input.organizationId,
      input.recruiterStatus,
      updatedOrganization.name,
      note,
    );

    return {
      organization: {
        id: updatedOrganization.id,
        name: updatedOrganization.name,
        recruiterStatus: updatedOrganization.recruiter_status,
      },
      review: {
        reviewerUserId: input.reviewerUserId,
        fromStatus: organization.recruiter_status,
        toStatus: input.recruiterStatus,
        note: note ?? null,
        changed: true,
      },
      notificationsCreated,
    };
  });
}
