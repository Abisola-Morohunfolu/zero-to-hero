import type { ReactNode } from "react";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";

import type { AppUserResponse } from "@/api/auth";
import { getRouteFromAppUser } from "@/lib/auth-routing";

import { useAuth } from "./auth-context";

type AllowedRole = NonNullable<AppUserResponse["user"]["platformRole"]>;

type RequireAuthProps = {
  allowedRoles: AllowedRole[];
  loginRole: "candidate" | "recruiter";
  children: ReactNode;
};

export function RequireAuth({ allowedRoles, loginRole, children }: RequireAuthProps) {
  const navigate = useNavigate();
  const auth = useAuth();

  useEffect(() => {
    if (auth.status === "loading") {
      return;
    }

    if (auth.status === "anonymous") {
      void navigate({ to: "/auth", search: { role: loginRole, mode: "login" } });
      return;
    }

    if (!auth.appUser) {
      void navigate({ to: "/auth", search: { role: loginRole, mode: "login" } });
      return;
    }

    const role = auth.appUser.user.platformRole;

    if (!role || !allowedRoles.includes(role)) {
      const destination = getRouteFromAppUser(auth.appUser);
      void navigate(destination ? { to: destination } : { to: "/" });
    }
  }, [allowedRoles, auth.appUser, auth.status, loginRole, navigate]);

  if (auth.status === "loading") {
    return <AuthStatusShell description="Checking your session and loading the correct workspace." title="Loading your account..." />;
  }

  if (auth.status === "anonymous" || !auth.appUser) {
    return null;
  }

  const role = auth.appUser.user.platformRole;

  if (!role || !allowedRoles.includes(role)) {
    return null;
  }

  return <>{children}</>;
}

function AuthStatusShell({ description, title }: { description: string; title: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#11161b] px-6 text-white">
      <div className="max-w-md space-y-3 rounded-[4px] border border-[#24323d] bg-[#152028] p-8 text-center shadow-[0_30px_60px_rgba(0,0,0,0.25)]">
        <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-[#d6ab54]">Session</p>
        <h1 className="font-display text-3xl tracking-[-0.03em] text-white">{title}</h1>
        <p className="text-sm leading-6 text-[#9ab0bf]">{description}</p>
      </div>
    </main>
  );
}
