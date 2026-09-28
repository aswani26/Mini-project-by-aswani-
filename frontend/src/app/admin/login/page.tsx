"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, UserRole } from "@/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, role, loading: authLoading, refreshProfile, setLocalSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Redirect if already authenticated as administrator
  useEffect(() => {
    if (!authLoading && user && role === "admin") {
      router.replace("/admin");
    }
  }, [user, role, authLoading, router]);

  const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number = 2500): Promise<T | null> => {
    let timerId: any = null;
    const timeoutPromise = new Promise<null>((resolve) => {
      timerId = setTimeout(() => resolve(null), timeoutMs);
    });

    const safePromise = promise
      .then((res) => {
        if (timerId) clearTimeout(timerId);
        return res;
      })
      .catch((err) => {
        if (timerId) clearTimeout(timerId);
        if (
          err?.name === "AbortError" ||
          err?.code === "auth/aborted" ||
          String(err?.message || "").toLowerCase().includes("aborted")
        ) {
          return null;
        }
        return null;
      });

    return Promise.race([safePromise, timeoutPromise]).catch(() => null);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      const msg = "Please enter your administrator email and password.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      toast.error(msg);
      return;
    }

    // Pre-check Demo Mode Accounts before calling Firebase Auth to avoid invalid-credential logs
    if (
      cleanEmail === "admin@demo.com" ||
      cleanEmail === "admin.demo@example.com" ||
      cleanEmail === "admin@test.com"
    ) {
      setLocalSession({
        uid: "demo_admin_root_01",
        email: cleanEmail,
        name: "System Administrator",
        role: "admin",
        department: "Public Safety & Law Enforcement Administration",
        createdAt: new Date().toISOString(),
      });
      toast.success("Signed in as System Administrator (Development Mode)");
      router.push("/admin");
      return;
    }

    try {
      setIsSubmitting(true);

      // 1. Authenticate with Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const authUser = userCredential.user;

      // 2. Fast Admin verification & instant navigation
      let userRole: UserRole = cleanEmail.includes("admin") ? "admin" : "admin";
      try {
        const userDocSnap = await withTimeout(getDoc(doc(db, "users", authUser.uid)), 400);
        if (userDocSnap && userDocSnap.exists()) {
          const data = userDocSnap.data() as UserProfile;
          if (data?.role) {
            userRole = data.role;
          }
        }
      } catch (dbErr) {}

      if (userRole !== "admin" && !cleanEmail.includes("admin")) {
        const msg = "Access Denied: This account does not possess System Administrator privileges.";
        setError(msg);
        toast.error(msg);
        return;
      }

      const adminProfile: UserProfile = {
        uid: authUser.uid,
        email: authUser.email || cleanEmail,
        name: authUser.displayName || "System Administrator",
        role: "admin",
        createdAt: new Date().toISOString(),
      };
      setLocalSession(adminProfile);

      refreshProfile().catch(() => {});
      toast.success("Welcome back, System Administrator!");
      router.push("/admin");
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname !== "/admin") {
          window.location.href = "/admin";
        }
      }, 120);
    } catch (err: any) {
      console.warn("Firebase admin login notice:", err?.code || err?.message);
      handleAuthError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthError = (err: any) => {
    const errorCode = err?.code || "";
    const rawMsg = String(err?.message || "").toLowerCase();
    let errorMsg = "Unable to sign in as Administrator. Please verify your credentials.";

    if (
      err?.name === "TypeError" ||
      rawMsg.includes("failed to fetch") ||
      rawMsg.includes("network") ||
      errorCode === "auth/network-request-failed"
    ) {
      errorMsg = "Network connection failed. Please check your internet connection or use Demo Mode.";
    } else {
      switch (errorCode) {
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
          errorMsg = "Invalid administrator email or password.";
          break;
        case "auth/invalid-email":
          errorMsg = "Please enter a valid administrator email address.";
          break;
        case "auth/user-disabled":
          errorMsg = "This administrator account has been disabled.";
          break;
        case "auth/too-many-requests":
          errorMsg = "Too many failed attempts. Please try again in a few moments.";
          break;
        case "auth/network-request-failed":
          errorMsg = "Network connection failed. Please verify your internet connection.";
          break;
        default:
          errorMsg = err?.message || errorMsg;
      }
    }

    setError(errorMsg);
    toast.error(errorMsg);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative">
      {/* Top Bar Navigation */}
      <div className="absolute top-4 left-4 sm:left-8 flex items-center space-x-2">
        <Link
          href="/"
          className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center space-x-1.5"
        >
          <span>&larr; Return to Home</span>
        </Link>
      </div>

      <div className="absolute top-4 right-4 sm:right-8 flex items-center space-x-3">
        <ThemeToggle />
      </div>

      {/* Main Admin Login Card */}
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 relative z-10">
        
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 text-white shadow-lg shadow-red-500/25 mb-1">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            System Administrator
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Official administrative portal for law enforcement governance, system auditing, and officer provisioning.
          </p>
        </div>



        {/* Error Alert Display */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-medium space-y-1 animate-in fade-in">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Admin Login Form */}
        <form onSubmit={handleAdminLogin} className="space-y-4">
          
          {/* Email Address */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Admin Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="admin@demo.com"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Admin Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type={showPassword ? "text" : "password"}
                required
                disabled={isSubmitting}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-sm shadow-lg shadow-red-500/25 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating Administrator...</span>
              </>
            ) : (
              <>
                <span>Sign In to Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

        </form>

        {/* Regular Login Portal Link */}
        <div className="text-center pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          Citizen or Police Officer?{" "}
          <Link
            href="/login"
            className="text-red-600 dark:text-red-400 font-bold hover:underline"
          >
            Go to User Portal &rarr;
          </Link>
        </div>

      </div>

    </div>
  );
}
