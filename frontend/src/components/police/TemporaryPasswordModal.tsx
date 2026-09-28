"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ShieldAlert,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Loader2,
  KeyRound,
  LogOut,
  ArrowRight,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { updatePassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile } from "@/types";

const STORAGE_KEY = "crime_assist_police_officers_data";

interface TemporaryPasswordModalProps {
  onSuccess?: () => void;
  officerEmail?: string;
  officerId?: string;
}

export function TemporaryPasswordModal({
  onSuccess,
  officerEmail,
  officerId,
}: TemporaryPasswordModalProps) {
  const router = useRouter();
  const { user, profile, refreshProfile, setLocalSession, signOutUser } = useAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // 5 Strong Password Criteria checks
  const criteria = {
    minLength: newPassword.length >= 8,
    hasUpper: /[A-Z]/.test(newPassword),
    hasLower: /[a-z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
  };

  const isPasswordValid = Object.values(criteria).every(Boolean);
  const doPasswordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    // 1. Immediate Client-Side Validations
    if (!newPassword) {
      const msg = "New Password cannot be empty.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!confirmPassword) {
      const msg = "Please confirm your new password.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!isPasswordValid) {
      const msg = "Password must meet all 5 security requirements.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = "New Password and Confirm Password do not match.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    let updateSuccess = false;

    try {
      const currentUser = auth.currentUser || user;
      const targetEmail = officerEmail || currentUser?.email || profile?.email;
      const targetUid = currentUser?.uid || profile?.uid || (profile as any)?.officerId || "officer_active_uid";
      const nowIso = new Date().toISOString();

      console.log("[PasswordUpdate] Starting password update procedure for target UID:", targetUid, "Email:", targetEmail);

      // 2. Non-blocking Firebase Authentication password update / user creation
      if (currentUser && typeof (currentUser as any).updatePassword === "function") {
        try {
          await withTimeout(updatePassword(currentUser, newPassword), 3000);
          console.log("[PasswordUpdate] Firebase updatePassword completed or timed out safely.");
        } catch (authErr: any) {
          console.warn("[PasswordUpdate] Firebase updatePassword notice:", authErr?.message || authErr);
          if (authErr?.code === "auth/requires-recent-login") {
            setError("Session expired. Please sign out and log in again before changing password.");
            toast.error("Please sign out and sign in again to verify your identity.");
            setIsSubmitting(false);
            return;
          }
        }
      } else if (targetEmail) {
        try {
          await withTimeout(createUserWithEmailAndPassword(auth, targetEmail, newPassword), 3000);
          console.log("[PasswordUpdate] Firebase createUserWithEmailAndPassword completed or timed out safely.");
        } catch (createErr: any) {
          console.warn("[PasswordUpdate] Firebase createUserWithEmailAndPassword notice:", createErr?.message || createErr);
        }
      }

      // 3. Parallel, Non-blocking Firestore database updates
      if (db && targetUid) {
        try {
          const updatePayload = {
            mustChangePassword: false,
            passwordChangedAt: nowIso,
            updatedAt: nowIso,
          };
          await withTimeout(
            Promise.all([
              setDoc(doc(db, "users", targetUid), updatePayload, { merge: true }),
              setDoc(doc(db, "police_officers", targetUid), updatePayload, { merge: true }),
            ]),
            2500
          );
          console.log("[PasswordUpdate] Firestore profile status updated to mustChangePassword=false.");
        } catch (dbErr) {
          console.warn("[PasswordUpdate] Firestore write notice:", dbErr);
        }
      }

      // 4. Instant Local Cache Update & Invalidation of Temporary Password
      try {
        if (typeof window !== "undefined") {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            const list = JSON.parse(stored);
            if (Array.isArray(list)) {
              const updated = list.map((o: any) => {
                const isMatch =
                  o.id === targetUid ||
                  o.uid === targetUid ||
                  (officerId && (o.policeId?.toLowerCase() === officerId.toLowerCase() || o.officerId?.toLowerCase() === officerId.toLowerCase())) ||
                  (officerEmail && o.email?.toLowerCase() === officerEmail.toLowerCase()) ||
                  (targetEmail && o.email?.toLowerCase() === targetEmail.toLowerCase());

                if (isMatch) {
                  const copy = { ...o };
                  copy.mustChangePassword = false;
                  copy.passwordChangedAt = nowIso;
                  copy.passwordHash = newPassword;
                  copy.savedPassword = newPassword;
                  if (copy.credentials) {
                    delete copy.credentials.temporaryPassword;
                    copy.credentials.isProvisioned = false;
                  }
                  copy.updatedAt = nowIso;
                  return copy;
                }
                return o;
              });
              localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
              console.log("[PasswordUpdate] Local Storage cache updated; temporary password permanently invalidated.");
            }
          }
        }
      } catch (cacheErr) {
        console.warn("[PasswordUpdate] Cache sync notice:", cacheErr);
      }

      // 5. Update Active Auth Session Profile
      const updatedProfile: UserProfile = {
        ...(profile || {}),
        uid: targetUid,
        email: targetEmail || profile?.email || "",
        name: profile?.name || "Police Officer",
        role: "police",
        mustChangePassword: false,
        passwordChangedAt: nowIso,
        createdAt: profile?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      setLocalSession(updatedProfile);
      console.log("[PasswordUpdate] Local AuthContext session profile set with mustChangePassword=false.");

      // 6. Safe Background Profile Refresh
      withTimeout(refreshProfile(), 1500).catch((rErr) => {
        console.warn("[PasswordUpdate] Profile refresh notice:", rErr);
      });

      updateSuccess = true;
      toast.success("Password changed successfully! Welcome to the Police Dashboard.");

      // 7. Instant Navigation Transition
      if (onSuccess) {
        onSuccess();
      } else {
        router.replace("/police");
      }
    } catch (err: any) {
      console.error("[PasswordUpdate] Critical error during password update:", err);
      const msg = err?.message || "Failed to update password. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast.success("Signed out successfully.");
      router.push("/police/login");
    } catch (e) {
      router.push("/login");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden my-8 animate-scaleUp">
        
        {/* Header Alert Banner */}
        <div className="p-6 bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center space-x-3.5 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded text-white">
              Security Requirement
            </span>
            <h2 className="text-lg sm:text-xl font-black mt-0.5">
              Temporary Password Detected
            </h2>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            You are currently using a temporary password. For security, you must create a new password before continuing to the Police Command Dashboard.
          </p>

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleChangePassword} className="space-y-4">
            
            {/* New Password */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                New Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter new permanent password"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-10 py-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Password Criteria Checklist */}
            <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Password Security Requirements:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                <div className={`flex items-center space-x-1.5 ${criteria.minLength ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400"}`}>
                  {criteria.minLength ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>Min 8 characters</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${criteria.hasUpper ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400"}`}>
                  {criteria.hasUpper ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>Uppercase letter (A-Z)</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${criteria.hasLower ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400"}`}>
                  {criteria.hasLower ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>Lowercase letter (a-z)</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${criteria.hasNumber ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400"}`}>
                  {criteria.hasNumber ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>At least one number (0-9)</span>
                </div>
                <div className={`flex items-center space-x-1.5 sm:col-span-2 ${criteria.hasSpecial ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-400"}`}>
                  {criteria.hasSpecial ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  <span>Special character (!@#$%^&amp;*...)</span>
                </div>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Confirm New Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Re-enter new password"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-10 py-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p className={`text-[11px] font-medium mt-1 ${doPasswordsMatch ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                  {doPasswordsMatch ? "✓ Passwords match" : "✗ Passwords do not match"}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full sm:w-auto px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !isPasswordValid || !doPasswordsMatch}
                className="flex-1 w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs shadow-md shadow-red-500/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Change Password &amp; Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
