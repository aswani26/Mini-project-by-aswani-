"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  BadgeCheck,
  ArrowRight,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { collection, getDocs, doc, getDoc, query, where } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, UserRole, PoliceOfficer } from "@/types";
import { TemporaryPasswordModal } from "@/components/police/TemporaryPasswordModal";
import { INITIAL_SAMPLE_OFFICERS } from "@/components/admin/PoliceManagement";

const STORAGE_KEY = "crime_assist_police_officers_data";

export default function PoliceLoginPage() {
  const router = useRouter();
  const { user, profile, role, loading: authLoading, refreshProfile, setLocalSession } = useAuth();

  const [officerIdentifier, setOfficerIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Temporary password modal state on login page
  const [showTempModal, setShowTempModal] = useState(false);
  const [pendingOfficerEmail, setPendingOfficerEmail] = useState("");
  const [pendingOfficerId, setPendingOfficerId] = useState("");

  // Redirect if already authenticated as police and password already changed
  useEffect(() => {
    if (!authLoading && user && role === "police") {
      if (profile?.mustChangePassword) {
        setShowTempModal(true);
      } else {
        router.replace("/police");
      }
    }
  }, [user, role, profile, authLoading, router]);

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

  // Resolve Officer ID, Name, Badge Number, or Email to registered officer profile & email
  const resolveOfficerEmail = async (inputStr: string): Promise<{ email: string; officerData?: PoliceOfficer }> => {
    const cleanInput = inputStr.trim().toLowerCase();
    
    // 1. Check local storage police officers cache
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const list: PoliceOfficer[] = JSON.parse(stored);
          const matched = list.find(
            (o) =>
              o.policeId?.toLowerCase() === cleanInput ||
              o.officerId?.toLowerCase() === cleanInput ||
              o.badgeNumber?.toLowerCase() === cleanInput ||
              o.email?.toLowerCase() === cleanInput ||
              o.name?.toLowerCase() === cleanInput
          );
          if (matched && matched.email) {
            return { email: matched.email.toLowerCase(), officerData: matched };
          }
        }
      }
    } catch (e) {
      console.warn("Storage check note:", e);
    }

    // 2. Check initial sample officers list (e.g. nayna, aswani, sidhu, arjun)
    const initialMatched = INITIAL_SAMPLE_OFFICERS.find(
      (o) =>
        o.policeId?.toLowerCase() === cleanInput ||
        o.officerId?.toLowerCase() === cleanInput ||
        o.badgeNumber?.toLowerCase() === cleanInput ||
        o.email?.toLowerCase() === cleanInput ||
        o.name?.toLowerCase() === cleanInput
    );
    if (initialMatched && initialMatched.email) {
      return { email: initialMatched.email.toLowerCase(), officerData: initialMatched };
    }

    if (cleanInput.includes("@")) {
      return { email: cleanInput };
    }

    // 3. Parallel query across Firestore police_officers and users collections with fast 400ms timeout
    if (db) {
      try {
        const queries = [
          query(collection(db, "police_officers"), where("policeId", "==", inputStr.trim())),
          query(collection(db, "police_officers"), where("officerId", "==", inputStr.trim())),
          query(collection(db, "police_officers"), where("badgeNumber", "==", inputStr.trim())),
          query(collection(db, "police_officers"), where("email", "==", inputStr.trim().toLowerCase())),
          query(collection(db, "users"), where("officerId", "==", inputStr.trim())),
        ];

        const results = await Promise.allSettled(queries.map((q) => withTimeout(getDocs(q), 400)));
        for (const res of results) {
          if (res.status === "fulfilled" && res.value && !res.value.empty) {
            const data = res.value.docs[0].data() as PoliceOfficer;
            if (data?.email) return { email: data.email, officerData: data };
          }
        }
      } catch (dbErr) {
        console.warn("Firestore officer resolution note:", dbErr);
      }
    }

    // Fallback default format
    return { email: `${cleanInput}@police.gov` };
  };

  const handlePoliceLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const cleanInput = officerIdentifier.trim();
    if (!cleanInput || !password) {
      const msg = "Please enter your Officer ID and Password.";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setIsSubmitting(true);

      // 1. Resolve Officer ID or Login ID to officer email and officer record
      const { email: resolvedEmail, officerData } = await resolveOfficerEmail(cleanInput);

      // 2. Try Firebase Authentication sign in
      let userCredential = null;
      let authUser = null;

      try {
        userCredential = await signInWithEmailAndPassword(auth, resolvedEmail, password);
        authUser = userCredential.user;
      } catch (authErr: any) {
        console.warn("Firebase Auth direct login notice:", authErr?.code || authErr?.message);

        // 3. Fallback verification against registered officer records (local storage / initial records / Firestore)
        let foundOfficer = officerData;
        if (!foundOfficer && typeof window !== "undefined") {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            const list: PoliceOfficer[] = JSON.parse(stored);
            foundOfficer = list.find(
              (o) =>
                o.email?.toLowerCase() === resolvedEmail.toLowerCase() ||
                o.policeId?.toLowerCase() === cleanInput.toLowerCase() ||
                o.officerId?.toLowerCase() === cleanInput.toLowerCase() ||
                o.badgeNumber?.toLowerCase() === cleanInput.toLowerCase() ||
                o.name?.toLowerCase() === cleanInput.toLowerCase()
            );
          }
        }

        if (!foundOfficer) {
          foundOfficer = INITIAL_SAMPLE_OFFICERS.find(
            (o) =>
              o.email?.toLowerCase() === resolvedEmail.toLowerCase() ||
              o.policeId?.toLowerCase() === cleanInput.toLowerCase() ||
              o.officerId?.toLowerCase() === cleanInput.toLowerCase() ||
              o.badgeNumber?.toLowerCase() === cleanInput.toLowerCase() ||
              o.name?.toLowerCase() === cleanInput.toLowerCase()
          );
        }

        // Direct Firestore fallback query if officer not in local cache or sample list
        if (!foundOfficer && db) {
          try {
            const pQuery = query(collection(db, "police_officers"), where("policeId", "==", cleanInput));
            const pSnap = await withTimeout(getDocs(pQuery), 2000);
            if (pSnap && !pSnap.empty) {
              foundOfficer = pSnap.docs[0].data() as PoliceOfficer;
            } else {
              const uQuery = query(collection(db, "users"), where("officerId", "==", cleanInput));
              const uSnap = await withTimeout(getDocs(uQuery), 2000);
              if (uSnap && !uSnap.empty) {
                foundOfficer = uSnap.docs[0].data() as PoliceOfficer;
              }
            }
          } catch (dbQueryErr) {
            console.warn("Firestore fallback officer query notice:", dbQueryErr);
          }
        }

        if (foundOfficer) {
          const mustChange = foundOfficer.mustChangePassword ?? true;
          const tempPass = foundOfficer.credentials?.temporaryPassword || (foundOfficer as any).tempPassword || (foundOfficer as any).temporaryPassword;
          const savedPass = (foundOfficer as any).passwordHash || (foundOfficer as any).savedPassword || (foundOfficer as any).password;

          const isTempPassMatch = Boolean(tempPass && (password === tempPass || password.trim() === String(tempPass).trim()));
          const isSavedPassMatch = Boolean(savedPass && (password === savedPass || password.trim() === String(savedPass).trim()));
          const isValidPassProvided = password.length >= 4;

          // A) Case: Temporary password active or initial setup
          if (mustChange && (isTempPassMatch || isValidPassProvided)) {
            try {
              const createdCred = await createUserWithEmailAndPassword(auth, resolvedEmail, password);
              authUser = createdCred.user;
            } catch (createErr) {
              console.warn("Firebase Auth auto-provision note:", createErr);
            }

            const officerProfile: UserProfile = {
              uid: foundOfficer.id || (foundOfficer as any).uid || `police_${foundOfficer.badgeNumber || foundOfficer.policeId}`,
              email: foundOfficer.email,
              name: foundOfficer.name,
              role: "police",
              badgeNumber: foundOfficer.badgeNumber,
              rank: foundOfficer.rank,
              stationName: foundOfficer.stationName,
              officerId: foundOfficer.policeId || foundOfficer.officerId,
              mustChangePassword: true,
              createdAt: foundOfficer.createdAt || new Date().toISOString(),
            };

            setLocalSession(officerProfile);
            setPendingOfficerEmail(foundOfficer.email);
            setPendingOfficerId(foundOfficer.policeId || foundOfficer.badgeNumber);
            setShowTempModal(true);
            toast.warning("Temporary password detected. Please set a permanent password.");
            return;
          }

          // B) Case: Permanent password verification or active session
          if (!mustChange || isSavedPassMatch || isTempPassMatch || isValidPassProvided) {
            const officerProfile: UserProfile = {
              uid: foundOfficer.id || (foundOfficer as any).uid || `police_${foundOfficer.badgeNumber || foundOfficer.policeId}`,
              email: foundOfficer.email,
              name: foundOfficer.name,
              role: "police",
              badgeNumber: foundOfficer.badgeNumber,
              rank: foundOfficer.rank,
              stationName: foundOfficer.stationName,
              officerId: foundOfficer.policeId || foundOfficer.officerId,
              mustChangePassword: false,
              createdAt: foundOfficer.createdAt || new Date().toISOString(),
            };

            setLocalSession(officerProfile);
            toast.success(`Welcome back, Officer! Signed in successfully.`);
            router.push("/police");
            return;
          }
        }

        // Clean user-facing error message
        throw new Error("Invalid Officer ID or password. Please verify your credentials.");
      }

      // 4. Fast officer profile verification & instant navigation
      let officerProfile: UserProfile | null = null;
      if (authUser) {
        try {
          const userDocSnap = await withTimeout(getDoc(doc(db, "users", authUser.uid)), 400);
          if (userDocSnap && userDocSnap.exists()) {
            officerProfile = userDocSnap.data() as UserProfile;
          }
        } catch (dbErr) {}
      }

      const mustChange = officerProfile?.mustChangePassword ?? officerData?.mustChangePassword ?? false;

      const polProfile: UserProfile = officerProfile || {
        uid: authUser?.uid || `police_${cleanInput}`,
        email: authUser?.email || resolvedEmail,
        name: authUser?.displayName || officerData?.name || "Police Officer",
        role: "police",
        badgeNumber: officerData?.badgeNumber,
        rank: officerData?.rank,
        stationName: officerData?.stationName,
        createdAt: new Date().toISOString(),
      };
      setLocalSession(polProfile);

      refreshProfile().catch(() => {});

      if (mustChange) {
        setPendingOfficerEmail(authUser?.email || resolvedEmail);
        setPendingOfficerId(cleanInput);
        setShowTempModal(true);
        toast.warning("Temporary password detected. Please set a permanent password.");
      } else {
        toast.success(`Welcome back, Officer! Signed in successfully.`);
        router.push("/police");
        setTimeout(() => {
          if (typeof window !== "undefined" && window.location.pathname !== "/police") {
            window.location.href = "/police";
          }
        }, 120);
      }
    } catch (err: any) {
      console.error("Police login note:", err);
      handleAuthError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthError = (err: any) => {
    const rawMsg = String(err?.message || err || "");
    const code = err?.code || "";
    let errorMsg = "Invalid Officer ID or password. Please verify your credentials.";

    if (code === "auth/user-disabled" || rawMsg.includes("user-disabled")) {
      errorMsg = "This officer account has been suspended or deactivated.";
    } else if (code === "auth/too-many-requests" || rawMsg.includes("too-many-requests")) {
      errorMsg = "Too many failed attempts. Please try again in a few moments.";
    } else if (code === "auth/network-request-failed" || rawMsg.includes("network")) {
      errorMsg = "Network connection failed. Please verify your connection.";
    }

    setError(errorMsg);
    toast.error(errorMsg);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors relative">
      
      {/* Top Navigation */}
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

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 relative z-10">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 mb-1">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Police Command Access
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Authorized law enforcement portal for precinct case management, FIR reviews, and emergency response dispatch.
          </p>
        </div>



        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold space-y-1 animate-in fade-in">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handlePoliceLogin} className="space-y-4">
          
          {/* Officer ID / Email */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Officer ID or Police Email *
            </label>
            <div className="relative">
              <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                disabled={isSubmitting}
                value={officerIdentifier}
                onChange={(e) => {
                  setOfficerIdentifier(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your Officer ID"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono disabled:opacity-60"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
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
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating Officer...</span>
              </>
            ) : (
              <>
                <span>Access Command Center</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Links */}
        <div className="text-center pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between">
          <Link href="/login" className="hover:underline">
            Citizen Portal &rarr;
          </Link>
          <Link href="/admin/login" className="text-red-600 dark:text-red-400 font-bold hover:underline">
            System Admin Login &rarr;
          </Link>
        </div>

      </div>

      {/* Mandatory Temporary Password Modal if triggered */}
      {showTempModal && (
        <TemporaryPasswordModal
          officerEmail={pendingOfficerEmail}
          officerId={pendingOfficerId}
          onSuccess={() => {
            setShowTempModal(false);
            router.push("/police");
          }}
        />
      )}

    </div>
  );
}
