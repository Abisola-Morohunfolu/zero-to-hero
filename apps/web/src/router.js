import { jsx as _jsx } from "react/jsx-runtime";
import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { RequireAuth } from "@/auth/require-auth";
import { AdminRecruiterReviewPage } from "@/pages/admin-review-page";
import { CandidateDashboardPage, CandidateOnboardingPage } from "@/pages/candidate-pages";
import { RecruiterDashboardPage, RecruiterPendingReviewPage, RecruiterReviewUpdatePage, RecruiterSetupPage, } from "@/pages/app-state-page";
import { AuthPage } from "@/pages/auth-page";
import { ResourcesPage } from "@/pages/resources-page";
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
    validateSearch: (search) => ({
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
    component: () => (_jsx(RequireAuth, { allowedRoles: ["admin"], loginRole: "recruiter", children: _jsx(AdminRecruiterReviewPage, {}) })),
});
const candidateOnboardingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/candidate/onboarding",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["candidate"], loginRole: "candidate", children: _jsx(CandidateOnboardingPage, {}) })),
});
const candidateDashboardRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/candidate/dashboard",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["candidate"], loginRole: "candidate", children: _jsx(CandidateDashboardPage, {}) })),
});
const recruiterSetupRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recruiter/setup",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["recruiter"], loginRole: "recruiter", children: _jsx(RecruiterSetupPage, {}) })),
});
const recruiterPendingReviewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recruiter/pending-review",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["recruiter"], loginRole: "recruiter", children: _jsx(RecruiterPendingReviewPage, {}) })),
});
const recruiterReviewUpdateRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recruiter/review-update",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["recruiter"], loginRole: "recruiter", children: _jsx(RecruiterReviewUpdatePage, {}) })),
});
const recruiterDashboardRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recruiter/dashboard",
    component: () => (_jsx(RequireAuth, { allowedRoles: ["recruiter"], loginRole: "recruiter", children: _jsx(RecruiterDashboardPage, {}) })),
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
function RootLayout() {
    return _jsx(Outlet, {});
}
