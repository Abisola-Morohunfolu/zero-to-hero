export const AUTH_APP_ROUTES = {
    adminRecruiterReview: "/admin/recruiter-review",
    candidateOnboarding: "/candidate/onboarding",
    candidateDashboard: "/candidate/dashboard",
    recruiterRejected: "/recruiter/review-update",
    recruiterSetup: "/recruiter/setup",
    recruiterPendingReview: "/recruiter/pending-review",
    recruiterDashboard: "/recruiter/dashboard",
};
export function getRouteFromProvisioningNextStep(nextStep) {
    switch (nextStep) {
        case "candidate_onboarding":
            return AUTH_APP_ROUTES.candidateOnboarding;
        case "candidate_dashboard":
            return AUTH_APP_ROUTES.candidateDashboard;
        case "recruiter_setup":
            return AUTH_APP_ROUTES.recruiterSetup;
        case "recruiter_setup_pending_review":
            return AUTH_APP_ROUTES.recruiterPendingReview;
        case "recruiter_dashboard":
            return AUTH_APP_ROUTES.recruiterDashboard;
        default:
            return null;
    }
}
export function getRouteFromAppUser(appUser) {
    if (appUser.user.accountStatus === "suspended") {
        return null;
    }
    switch (appUser.user.platformRole) {
        case "admin":
            return AUTH_APP_ROUTES.adminRecruiterReview;
        case "candidate":
            return appUser.candidateProfile?.onboardingStatus === "completed"
                ? AUTH_APP_ROUTES.candidateDashboard
                : AUTH_APP_ROUTES.candidateOnboarding;
        case "recruiter": {
            const firstOrganization = appUser.organizations[0];
            if (!firstOrganization) {
                return AUTH_APP_ROUTES.recruiterSetup;
            }
            switch (firstOrganization.recruiterStatus) {
                case "approved":
                    return AUTH_APP_ROUTES.recruiterDashboard;
                case "rejected":
                    return AUTH_APP_ROUTES.recruiterRejected;
                case "pending_review":
                default:
                    return AUTH_APP_ROUTES.recruiterPendingReview;
            }
        }
        default:
            return null;
    }
}
