import { Outlet, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";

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

const routeTree = rootRoute.addChildren([homeRoute, authRoute, resourcesRoute]);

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
