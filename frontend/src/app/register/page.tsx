"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile } from "@/types";

import { validateCitizenColumn } from "@/lib/validationSchemas";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();
  const { setLocalSession } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // 1. Column-by-column validation (Citizen Module)
    const nameVal = validateCitizenColumn.name(cleanName);
    if (!nameVal.isValid) {
      setError(nameVal.error!);
      toast.error(nameVal.error!);
      return;
    }

    const emailVal = validateCitizenColumn.email(cleanEmail);
    if (!emailVal.isValid) {
      setError(emailVal.error!);
      toast.error(emailVal.error!);
      return;
    }

    const passVal = validateCitizenColumn.password(password);
    if (!passVal.isValid) {
      setError(passVal.error!);
      toast.error(passVal.error!);
      return;
    }

    const confirmPassVal = validateCitizenColumn.confirmPassword(password, confirmPassword);
    if (!confirmPassVal.isValid) {
      setError(confirmPassVal.error!);
      toast.error(confirmPassVal.error!);
      return;
    }

    try {
      setLoading(true);

      // 2. Step 1: Create account in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        password
      );
      const user = userCredential.user;

      // 3. Step 2: Prepare Citizen Profile Document for Firestore with Authenticated UID
      const nowIso = new Date().toISOString();
      const userDoc: UserProfile = {
        uid: user.uid,
        name: cleanName,
        email: cleanEmail,
        role: "citizen",
        isKycCompleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // 4. Update local session state immediately so role is registered as citizen
      setLocalSession(userDoc);

      // 5. Update display name & persist to Firestore with bounded timeout (never hangs)
      await withTimeout(updateProfile(user, { displayName: cleanName }), 2000).catch((pErr) => {
        console.warn("Could not update auth display name:", pErr);
      });

      await withTimeout(setDoc(doc(db, "users", user.uid), userDoc), 2500).catch((fsErr) => {
        console.warn("Firestore document write notice:", fsErr);
      });

      toast.success("Citizen account registered successfully!");
      router.push("/citizen");
    } catch (err: any) {
      console.error("Firebase citizen registration error:", err);
      const code = err?.code || "";

      let errorMsg = "Registration failed. Please try again.";

      switch (code) {
        case "auth/email-already-in-use":
          errorMsg = "This email is already registered. Please sign in.";
          break;
        case "auth/weak-password":
          errorMsg = "Password does not meet the required security level (minimum 6 characters).";
          break;
        case "auth/invalid-email":
          errorMsg = "Please enter a valid email address.";
          break;
        case "auth/network-request-failed":
          errorMsg = "Network connection failed. Please check your internet connection.";
          break;
        case "auth/operation-not-allowed":
          errorMsg = "Email/Password sign-in is disabled in your Firebase Console.";
          break;
        case "auth/configuration-not-found":
          errorMsg = "Firebase Authentication is not initialized in your Firebase Console.";
          break;
        default:
          errorMsg = err?.message || "Registration failed. Please try again.";
      }

      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative">
      {/* Top Bar Theme Toggle */}
      <div className="absolute top-4 right-4 flex items-center space-x-3">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center space-x-2 group">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 text-white shadow-md shadow-red-500/20 group-hover:scale-105 transition-transform">
              <Shield className="w-7 h-7" />
            </div>
          </Link>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Register a Citizen
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create an official citizen account for crime reporting
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium flex items-center space-x-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Field 1: Name */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="text"
                required
                disabled={loading}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Full Name"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
              />
            </div>
          </div>

          {/* Field 2: Email ID */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email ID *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="you@example.com"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
              />
            </div>
          </div>

          {/* Field 3: Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type={showPassword ? "text" : "password"}
                required
                disabled={loading}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="•••••••• (Min 6 characters)"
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

          {/* Field 4: Confirm Password */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Confirm Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                disabled={loading}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Single Register Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-sm shadow-lg shadow-red-500/25 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering Account...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Register</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          Already registered?{" "}
          <Link href="/login" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}


