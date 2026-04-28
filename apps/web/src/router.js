import { jsx as _jsx } from "react/jsx-runtime";
import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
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
const routeTree = rootRoute.addChildren([homeRoute, authRoute, resourcesRoute]);
export const router = createRouter({
    routeTree,
});
function RootLayout() {
    return _jsx(Outlet, {});
}
