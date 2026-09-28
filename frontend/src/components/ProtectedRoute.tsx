"use client";

import { useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types";
import { ShieldAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  redirectOnUnauthorized?: boolean;
  unauthenticatedRedirectPath?: string;
}

export function ProtectedRoute({
  children,
  allowedRoles,
  redirectOnUnauthorized = true,
  unauthenticatedRedirectPath,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, role, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    // 1. Not Authenticated
    if (!user) {
      let hasStoredSession = false;
      if (typeof window !== "undefined") {
        try {
          const stored = sessionStorage.getItem("crime_assist_demo_profile") || localStorage.getItem("crime_assist_demo_profile");
          if (stored) hasStoredSession = true;
        } catch (e) {}
      }
      if (hasStoredSession) {
        return; // Don't redirect while session is hydrating in AuthContext
      }

      const targetRedirect =
        unauthenticatedRedirectPath ||
        (allowedRoles && allowedRoles.length === 1 && allowedRoles[0] === "admin"
          ? "/admin/login"
          : "/login");
      router.replace(targetRedirect);
      return;
    }

    // 2. Role Check
    if (allowedRoles && allowedRoles.length > 0 && role) {
      if (!allowedRoles.includes(role)) {
        toast.error(`Access Denied: You do not have permission to access this portal (${role.toUpperCase()} role).`);
        if (redirectOnUnauthorized) {
          if (role === "admin") {
            router.replace("/admin");
          } else if (role === "police") {
            router.replace("/police");
          } else {
            router.replace("/citizen");
          }
        }
      }
    }
  }, [user, role, loading, allowedRoles, redirectOnUnauthorized, router]);

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4">
        <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
          <div className="p-4 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 shadow-lg animate-pulse">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <div>
            <h3 className="text-base font-bold">Verifying Access Permissions...</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Checking authenticated session and role security credentials
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Not Logged In
  if (!user) {
    return null;
  }

  // Role Not Allowed
  if (allowedRoles && allowedRoles.length > 0 && role && !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-red-200 dark:border-red-900/60 shadow-xl text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-red-600 dark:text-red-400">Unauthorized Access Attempt</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Your current account role (<span className="font-mono font-bold uppercase">{role}</span>) is not permitted to view this portal.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                if (role === "admin") router.push("/admin");
                else if (role === "police") router.push("/police");
                else router.push("/citizen");
              }}
              className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
            >
              Return to Your Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
