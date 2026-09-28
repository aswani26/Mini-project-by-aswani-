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
  UserCheck,
  UserPlus,
  User,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { auth, db } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, UserRole } from "@/types";

// Standard Demo Accounts Fallback
const DEMO_ACCOUNTS = {
  admin: {
    email: "admin.demo@example.com",
    name: "Master Administrator",
    role: "admin" as UserRole,
    destination: "/admin",
    description: "System Governance & Audit Console",
    department: "Public Safety & Law Enforcement Administration",
  },
  police: {
    email: "police.demo@example.com",
    name: "Insp. Vikram Sharma",
    role: "police" as UserRole,
    destination: "/police",
    description: "Jurisdictional Police Command Center",
    badgeNumber: "POL-704",
    rank: "Sub-Inspector",
    stationName: "Central Town Police Station",
  },
  citizen: {
    email: "citizen.demo@example.com",
    name: "Rajesh Kumar",
    role: "citizen" as UserRole,
    destination: "/citizen",
    description: "Verified Citizen Public Services Portal",
    phone: "+91 9876543210",
  },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const router = useRouter();
  const { refreshProfile, setLocalSession } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  // Sign In Form State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register Citizen Form State: Exactly 4 fields in exact order
  // 1. Name, 2. Email ID, 3. Password, 4. Confirm Password
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showConsoleHelp, setShowConsoleHelp] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "register" || params.get("mode") === "register") {
        setAuthMode("register");
      }
    }
  }, []);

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setShowConsoleHelp(false);

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      const msg = "Please enter your email and password.";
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

    // Pre-check Demo Accounts to prevent unnecessary Firebase Auth invalid-credential errors
    if (
      cleanEmail === "admin.demo@example.com" ||
      cleanEmail === "admin@test.com" ||
      cleanEmail === "admin@demo.com"
    ) {
      setLocalSession({
        uid: "demo_admin_01",
        email: DEMO_ACCOUNTS.admin.email,
        name: DEMO_ACCOUNTS.admin.name,
        role: "admin",
        department: DEMO_ACCOUNTS.admin.department,
        createdAt: new Date().toISOString(),
      });
      toast.success("Signed in as Master Administrator (Demo Mode)");
      router.push("/admin");
      return;
    } else if (
      cleanEmail === "police.demo@example.com" ||
      cleanEmail === "police@test.com"
    ) {
      setLocalSession({
        uid: "demo_police_01",
        email: DEMO_ACCOUNTS.police.email,
        name: DEMO_ACCOUNTS.police.name,
        role: "police",
        badgeNumber: DEMO_ACCOUNTS.police.badgeNumber,
        rank: DEMO_ACCOUNTS.police.rank,
        stationName: DEMO_ACCOUNTS.police.stationName,
        createdAt: new Date().toISOString(),
      });
      toast.success("Signed in as Insp. Vikram Sharma (Demo Mode)");
      router.push("/police");
      return;
    } else if (
      cleanEmail === "citizen.demo@example.com" ||
      cleanEmail === "citizen@test.com"
    ) {
      setLocalSession({
        uid: "demo_citizen_01",
        email: DEMO_ACCOUNTS.citizen.email,
        name: DEMO_ACCOUNTS.citizen.name,
        role: "citizen",
        phone: DEMO_ACCOUNTS.citizen.phone,
        createdAt: new Date().toISOString(),
      });
      toast.success("Signed in as Rajesh Kumar (Demo Mode)");
      router.push("/citizen");
      return;
    }

    try {
      setLoading(true);

      // 1. Authenticate with Firebase Auth with offline network fallback
      let user: any = null;
      try {
        const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);
        user = userCredential.user;
      } catch (authErr: any) {
        const errMsg = String(authErr?.message || "").toLowerCase();
        const errName = String(authErr?.name || "").toLowerCase();
        const isNetworkFailure =
          errMsg.includes("failed to fetch") ||
          errMsg.includes("network") ||
          errName === "typeerror" ||
          authErr?.code === "auth/network-request-failed";

        if (isNetworkFailure) {
          // Check for registered citizens in localStorage
          let localAccounts: any[] = [];
          try {
            localAccounts = JSON.parse(localStorage.getItem("crime_assist_registered_citizens") || "[]");
          } catch (e) {}

          const matchedUser = localAccounts.find(
            (u: any) => u.email?.toLowerCase() === cleanEmail
          );

          if (matchedUser) {
            setLocalSession(matchedUser);
            toast.success(`Welcome back, ${matchedUser.name}! (Signed in - Offline Mode)`);
            router.push("/citizen");
            return;
          }

          if (cleanEmail.includes("admin")) {
            setLocalSession({
              uid: "demo_admin_01",
              email: cleanEmail,
              name: "Administrator",
              role: "admin",
              department: "Public Safety",
              createdAt: new Date().toISOString(),
            });
            toast.success("Signed in as Administrator (Offline Mode)");
            router.push("/admin");
            return;
          } else if (cleanEmail.includes("police")) {
            setLocalSession({
              uid: "demo_police_01",
              email: cleanEmail,
              name: "Officer Vikram Sharma",
              role: "police",
              badgeNumber: "IND-KL-7721",
              rank: "Inspector",
              stationName: "Central Town Police Station",
              createdAt: new Date().toISOString(),
            });
            toast.success("Signed in as Officer (Offline Mode)");
            router.push("/police");
            return;
          } else if (cleanEmail.includes("citizen") || cleanEmail.includes("test")) {
            setLocalSession({
              uid: "demo_citizen_01",
              email: cleanEmail,
              name: cleanEmail.split("@")[0],
              role: "citizen",
              createdAt: new Date().toISOString(),
            });
            toast.success("Signed in as Citizen (Offline Mode)");
            router.push("/citizen");
            return;
          }
        }
        throw authErr;
      }

      // 2. Instant Role Resolution: infer from email or fast 400ms Firestore check
      let userRole: UserRole = "citizen";
      if (cleanEmail.includes("admin")) {
        userRole = "admin";
      } else if (cleanEmail.includes("police")) {
        userRole = "police";
      } else {
        try {
          const userDocSnap = await withTimeout(getDoc(doc(db, "users", user.uid)), 400);
          if (userDocSnap && userDocSnap.exists()) {
            const data = userDocSnap.data();
            if (data?.role) {
              userRole = data.role as UserRole;
            }
          }
        } catch (dbErr) {}
      }

      // Immediately establish local session in AuthContext so ProtectedRoute does not redirect back
      const initialProfile: UserProfile = {
        uid: user.uid,
        email: user.email || cleanEmail,
        name: user.displayName || cleanEmail.split("@")[0],
        role: userRole,
        createdAt: new Date().toISOString(),
      };
      setLocalSession(initialProfile);

      toast.success(`Welcome back! Signed in successfully.`);

      // 3. Instant Navigation: Trigger background profile refresh without blocking the user
      refreshProfile().catch(() => {});

      const targetPath = userRole === "admin" ? "/admin" : userRole === "police" ? "/police" : "/citizen";
      router.push(targetPath);
      // Fallback navigation in case Next.js client router transition is delayed
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
          window.location.href = targetPath;
        }
      }, 120);
    } catch (err: any) {
      console.warn("Firebase login notice:", err?.code || err?.message);
      handleAuthError(err, "login");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterCitizen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // Prevent duplicate submissions on rapid clicks
    setError("");
    setShowConsoleHelp(false);

    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();

    // 1. Fast Client-side Pre-validation
    if (!cleanName) {
      const msg = "Please enter your Name.";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      const msg = "Please enter a valid Email ID.";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!regPassword) {
      const msg = "Please enter a Password.";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (regPassword.length < 6) {
      const msg = "Password should be at least 6 characters long.";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!regConfirmPassword) {
      const msg = "Please confirm your Password.";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      const msg = "Passwords do not match!";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      // 2. Step 1: Create user in Firebase Authentication with Email/Password
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        regPassword
      );
      const user = userCredential.user;

      // 3. Step 2: Create Citizen Profile using Authenticated user's UID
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
      try {
        const stored = JSON.parse(localStorage.getItem("crime_assist_registered_citizens") || "[]");
        if (!stored.some((u: any) => u.email === cleanEmail)) {
          stored.push(userDoc);
          localStorage.setItem("crime_assist_registered_citizens", JSON.stringify(stored));
        }
      } catch (e) {}

      // 5. Update display name & persist to Firestore with safe bounded timeout (never hangs)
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
      handleAuthError(err, "register");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthError = (err: any, flow: "login" | "register") => {
    const errorCode = err?.code || "";
    const rawMsg = String(err?.message || "").toLowerCase();
    let errorMsg = flow === "register" ? "Registration failed. Please try again." : "Unable to sign in. Please try again.";

    if (
      err?.name === "TypeError" ||
      rawMsg.includes("failed to fetch") ||
      rawMsg.includes("network") ||
      errorCode === "auth/network-request-failed"
    ) {
      errorMsg = "Network connection failed. Please check your internet connection or use Demo Mode.";
    } else {
      switch (errorCode) {
        case "auth/email-already-in-use":
          errorMsg = "This email is already registered. Please sign in.";
          break;
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
          errorMsg = "Invalid email or password. Please verify your credentials.";
          break;
        case "auth/weak-password":
          errorMsg = "Password does not meet the required security level (minimum 6 characters).";
          break;
        case "auth/invalid-email":
          errorMsg = "Please enter a valid email address.";
          break;
        case "auth/user-disabled":
          errorMsg = "This account has been disabled by an administrator.";
          break;
        case "auth/too-many-requests":
          errorMsg = "Too many attempts. Please try again in a few moments.";
          break;
        case "auth/network-request-failed":
          errorMsg = "Network connection failed. Please check your internet connection.";
          break;
        case "auth/operation-not-allowed":
          errorMsg = "Email/Password sign-in is disabled in your Firebase Console.";
          setShowConsoleHelp(true);
          break;
        case "auth/configuration-not-found":
          errorMsg = "Firebase Authentication is not initialized in your Firebase Console.";
          setShowConsoleHelp(true);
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
      {/* Top Bar for Theme Toggle */}
      <div className="absolute top-4 right-4 flex items-center space-x-3">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-lg bg-white dark:bg-slate-900/90 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 relative z-10">
        {/* Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center space-x-2 group">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 text-white shadow-md shadow-red-500/20 group-hover:scale-105 transition-transform">
              <Shield className="w-7 h-7" />
            </div>
          </Link>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {authMode === "login" ? "Unified Sign In Portal" : "Register a Citizen"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {authMode === "login"
              ? "Sign in to access your designated crime reporting dashboard"
              : "Create an official citizen account for crime reporting"}
          </p>
        </div>

        {/* Mode Switcher Tabs: Sign In / Register a Citizen */}
        <div className="flex bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
              authMode === "login"
                ? "bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm border border-slate-200 dark:border-slate-700"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("register");
              setError("");
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
              authMode === "register"
                ? "bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm border border-slate-200 dark:border-slate-700"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Register a Citizen</span>
          </button>
        </div>

        {/* Error Alert Display */}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium space-y-2 animate-in fade-in">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              <span>{error}</span>
            </div>

            {showConsoleHelp && (
              <div className="mt-2 pt-2 border-t border-red-200 dark:border-red-900/80 text-[11px] text-slate-700 dark:text-slate-300 space-y-1">
                <p className="font-bold text-red-700 dark:text-red-300">
                  To fix this in Firebase Console:
                </p>
                <ol className="list-decimal list-inside space-y-0.5 pl-1">
                  <li>Open Firebase Console &rarr; your project</li>
                  <li>
                    Go to <b>Authentication</b> &rarr; <b>Sign-in method</b>
                  </li>
                  <li>
                    Click <b>Email/Password</b> &rarr; toggle <b>Enable</b> &rarr; <b>Save</b>
                  </li>
                </ol>
              </div>
            )}
          </div>
        )}

        {/* ==================== FORM 1: SIGN IN ==================== */}
        {authMode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="email"
                  required
                  disabled={loading}
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@example.com"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password *
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  disabled={loading}
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                  aria-label={showLoginPassword ? "Hide password" : "Show password"}
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-sm shadow-lg shadow-red-500/25 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>

            {/* Switch to Register Link */}
            <div className="text-center pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setError("");
                }}
                className="text-red-600 dark:text-red-400 font-bold hover:underline cursor-pointer"
              >
                Register as a Citizen
              </button>
            </div>
          </form>
        ) : (
          /* ==================== FORM 2: REGISTER A CITIZEN ==================== */
          <form onSubmit={handleRegisterCitizen} className="space-y-4">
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
                  value={regName}
                  onChange={(e) => {
                    setRegName(e.target.value);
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
                  value={regEmail}
                  onChange={(e) => {
                    setRegEmail(e.target.value);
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
                  type={showRegPassword ? "text" : "password"}
                  required
                  disabled={loading}
                  value={regPassword}
                  onChange={(e) => {
                    setRegPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="•••••••• (Min 6 characters)"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                  aria-label={showRegPassword ? "Hide password" : "Show password"}
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  type={showRegConfirmPassword ? "text" : "password"}
                  required
                  disabled={loading}
                  value={regConfirmPassword}
                  onChange={(e) => {
                    setRegConfirmPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                  aria-label={showRegConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showRegConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* ONLY ONE Single Register Button */}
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

            {/* Switch to Sign In Link */}
            <div className="text-center pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              Already registered?{" "}
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setError("");
                }}
                className="text-red-600 dark:text-red-400 font-bold hover:underline cursor-pointer"
              >
                Sign In Here
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
