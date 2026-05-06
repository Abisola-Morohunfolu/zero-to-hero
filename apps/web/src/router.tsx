import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";

import { RequireAuth } from "@/auth/require-auth";
import { AdminRecruiterReviewPage } from "@/pages/admin-review-page";
import { CandidateDashboardPage, CandidateOnboardingPage } from "@/pages/candidate-pages";
import {
  RecruiterDashboardPage,
  RecruiterPendingReviewPage,
  RecruiterReviewUpdatePage,
  RecruiterSetupPage,
} from "@/pages/app-state-page";
import { AuthPage } from "@/pages/auth-page";
import { ResourcesPage } from "@/pages/resources-page";

type AuthSearch = {
  role?: string;
  mode?: string;
};

const rootRoute = createRootRoute({
  component: RootLayout,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: ResourcesPage,
});

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth",
  validateSearch: (search: AuthSearch) => ({
    role: search.role === "recruiter" ? "recruiter" : "candidate",
    mode: search.mode === "login" ? "login" : "signup",
  }),
  component: AuthPage,
});

const resourcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/resources",
  component: ResourcesPage,
});

const adminRecruiterReviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/recruiter-review",
  component: () => (
    <RequireAuth allowedRoles={["admin"]} loginRole="recruiter">
      <AdminRecruiterReviewPage />
    </RequireAuth>
  ),
});

const candidateOnboardingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/candidate/onboarding",
  component: () => (
    <RequireAuth allowedRoles={["candidate"]} loginRole="candidate">
      <CandidateOnboardingPage />
    </RequireAuth>
  ),
});

const candidateDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/candidate/dashboard",
  component: () => (
    <RequireAuth allowedRoles={["candidate"]} loginRole="candidate">
      <CandidateDashboardPage />
    </RequireAuth>
  ),
});

const recruiterSetupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/setup",
  component: () => (
    <RequireAuth allowedRoles={["recruiter"]} loginRole="recruiter">
      <RecruiterSetupPage />
    </RequireAuth>
  ),
});

const recruiterPendingReviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/pending-review",
  component: () => (
    <RequireAuth allowedRoles={["recruiter"]} loginRole="recruiter">
      <RecruiterPendingReviewPage />
    </RequireAuth>
  ),
});

const recruiterReviewUpdateRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/review-update",
  component: () => (
    <RequireAuth allowedRoles={["recruiter"]} loginRole="recruiter">
      <RecruiterReviewUpdatePage />
    </RequireAuth>
  ),
});

const recruiterDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/dashboard",
  component: () => (
    <RequireAuth allowedRoles={["recruiter"]} loginRole="recruiter">
      <RecruiterDashboardPage />
    </RequireAuth>
  ),
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  authRoute,
  resourcesRoute,
  adminRecruiterReviewRoute,
  candidateOnboardingRoute,
  candidateDashboardRoute,
  recruiterSetupRoute,
  recruiterPendingReviewRoute,
  recruiterReviewUpdateRoute,
  recruiterDashboardRoute,
]);

export const router = createRouter({
  routeTree,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

function RootLayout() {
  return <Outlet />;
}
