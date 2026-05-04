import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";

import {
  CandidateDashboardPage,
  CandidateOnboardingPage,
  RecruiterDashboardPage,
  RecruiterPendingReviewPage,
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

const candidateOnboardingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/candidate/onboarding",
  component: CandidateOnboardingPage,
});

const candidateDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/candidate/dashboard",
  component: CandidateDashboardPage,
});

const recruiterSetupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/setup",
  component: RecruiterSetupPage,
});

const recruiterPendingReviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/pending-review",
  component: RecruiterPendingReviewPage,
});

const recruiterDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/recruiter/dashboard",
  component: RecruiterDashboardPage,
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  authRoute,
  resourcesRoute,
  candidateOnboardingRoute,
  candidateDashboardRoute,
  recruiterSetupRoute,
  recruiterPendingReviewRoute,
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
