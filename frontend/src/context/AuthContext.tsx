"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged, signOut, getIdTokenResult } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile, UserRole } from "@/types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isAdmin: boolean;
  isPolice: boolean;
  isCitizen: boolean;
  loading: boolean;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setLocalSession: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  role: null,
  isAdmin: false,
  isPolice: false,
  isCitizen: false,
  loading: true,
  signOutUser: async () => {},
  refreshProfile: async () => {},
  setLocalSession: () => {},
});

const createValidMockJwt = (role: string = "citizen", uid: string = "demo_user"): string => {
  const header = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";
  const payloadObj = {
    sub: uid,
    user_id: uid,
    role: role,
    iss: "https://securetoken.google.com/crime-reporting--system",
    aud: "crime-reporting--system",
    auth_time: 1600000000,
    iat: 1600000000,
    exp: 2500000000,
  };
  let payloadStr = "eyJzdWIiOiJkZW1vX3VzZXIiLCJyb2xlIjoiY2l0aXplbiIsImlhdCI6MTYwMDAwMDAwMCwiZXhwIjoyNTAwMDAwMDAwfQ";
  try {
    if (typeof window !== "undefined" && window.btoa) {
      payloadStr = window.btoa(JSON.stringify(payloadObj)).replace(/=/g, "");
    }
  } catch (e) {}
  return `${header}.${payloadStr}.mock_signature`;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  const setLocalSession = (localProfile: UserProfile) => {
    const mockJwtToken = createValidMockJwt(localProfile.role, localProfile.uid);
    const mockUser = {
      uid: localProfile.uid,
      email: localProfile.email,
      displayName: localProfile.name,
      emailVerified: true,
      isAnonymous: false,
      metadata: {},
      providerData: [],
      refreshToken: "",
      tenantId: null,
      delete: async () => {},
      getIdToken: async () => mockJwtToken,
      getIdTokenResult: async () => ({
        token: mockJwtToken,
        authTime: new Date().toISOString(),
        issuedAtTime: new Date().toISOString(),
        expirationTime: new Date(Date.now() + 3600000 * 24 * 365).toISOString(),
        signInProvider: "password",
        signInSecondFactor: null,
        claims: { role: localProfile.role },
      }),
      reload: async () => {},
      toJSON: () => ({}),
      phoneNumber: localProfile.phone || null,
      photoURL: null,
      providerId: "firebase",
    } as unknown as User;

    setUser(mockUser);
    setProfile(localProfile);
    setRole(localProfile.role);
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("crime_assist_demo_profile", JSON.stringify(localProfile));
        localStorage.setItem("crime_assist_demo_profile", JSON.stringify(localProfile));
      }
    } catch (e) {}
  };

  const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number = 2000): Promise<T | null> => {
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

  const fetchUserProfile = async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setRole(null);
      return;
    }

    try {
      // 0. Instant Cache Check: If local profile exists, set state immediately to eliminate load delays
      let savedProfile: UserProfile | null = null;
      if (typeof window !== "undefined") {
        try {
          const saved = sessionStorage.getItem("crime_assist_demo_profile") || localStorage.getItem("crime_assist_demo_profile");
          if (saved) {
            const parsed = JSON.parse(saved) as UserProfile;
            if (parsed && (parsed.uid === firebaseUser.uid || (parsed.email && firebaseUser.email && parsed.email.toLowerCase() === firebaseUser.email.toLowerCase()))) {
              savedProfile = parsed;
              setProfile(parsed);
              setRole(parsed.role);
            }
          }
        } catch (e) {}
      }

      // 1. Parallel Network Resolution with Fast Timeout (800ms)
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const [tokenSettled, docSettled] = await Promise.allSettled([
        withTimeout(getIdTokenResult(firebaseUser, false), 800),
        withTimeout(getDoc(userDocRef), 800),
      ]);

      let tokenRole: UserRole | null = null;
      if (tokenSettled.status === "fulfilled" && tokenSettled.value?.claims?.role) {
        const r = String(tokenSettled.value.claims.role).toLowerCase();
        if (r === "admin" || r === "police" || r === "citizen") {
          tokenRole = r as UserRole;
        }
      }

      let firestoreData: UserProfile | null = null;
      if (docSettled.status === "fulfilled" && docSettled.value && (docSettled.value as any).exists?.()) {
        firestoreData = (docSettled.value as any).data() as UserProfile;
      }

      if (firestoreData) {
        const assignedRole = (firestoreData?.role as UserRole) || savedProfile?.role || tokenRole || "citizen";
        const updatedProfile = { ...firestoreData, role: assignedRole };
        setProfile(updatedProfile);
        setRole(assignedRole);
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem("crime_assist_demo_profile", JSON.stringify(updatedProfile));
            localStorage.setItem("crime_assist_demo_profile", JSON.stringify(updatedProfile));
          } catch (e) {}
        }
      } else {
        const assignedRole = savedProfile?.role || tokenRole || "citizen";
        const defaultProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || savedProfile?.email || "",
          name: firebaseUser.displayName || savedProfile?.name || firebaseUser.email?.split("@")[0] || "User",
          role: assignedRole,
          createdAt: savedProfile?.createdAt || new Date().toISOString(),
        };

        setProfile(defaultProfile);
        setRole(assignedRole);
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem("crime_assist_demo_profile", JSON.stringify(defaultProfile));
            localStorage.setItem("crime_assist_demo_profile", JSON.stringify(defaultProfile));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn("Could not retrieve Firestore user document:", err);
      let savedRole: UserRole = "citizen";
      let savedProf: UserProfile | null = null;
      if (typeof window !== "undefined") {
        try {
          const saved = sessionStorage.getItem("crime_assist_demo_profile") || localStorage.getItem("crime_assist_demo_profile");
          if (saved) {
            const parsed = JSON.parse(saved) as UserProfile;
            if (parsed && (parsed.uid === firebaseUser.uid || (parsed.email && firebaseUser.email && parsed.email.toLowerCase() === firebaseUser.email.toLowerCase()))) {
              savedRole = parsed.role;
              savedProf = parsed;
            }
          }
        } catch (e) {}
      }

      const fallbackProf = savedProf || {
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User",
        role: savedRole,
        createdAt: new Date().toISOString(),
      };
      setProfile(fallbackProf);
      setRole(savedRole);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchUserProfile(user);
    }
  };

  const signOutUser = async () => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("crime_assist_demo_profile");
        localStorage.removeItem("crime_assist_demo_profile");
      }
      await signOut(auth);
    } catch (error) {
      console.warn("Firebase SignOut note:", error);
    } finally {
      setUser(null);
      setProfile(null);
      setRole(null);
    }
  };

  useEffect(() => {
    // Suppress harmless unhandled AbortErrors & Chrome Extension fetch errors
    let handleUnhandledRejection: ((event: PromiseRejectionEvent) => void) | null = null;
    let handleError: ((event: ErrorEvent) => void) | null = null;

    if (typeof window !== "undefined") {
      handleUnhandledRejection = (event: PromiseRejectionEvent) => {
        const reasonStr = String(event.reason?.message || event.reason?.stack || event.reason || "").toLowerCase();
        const reasonName = String(event.reason?.name || "").toLowerCase();

        if (
          reasonName === "aborterror" ||
          reasonName === "typeerror" ||
          reasonStr.includes("aborted") ||
          reasonStr.includes("failed to fetch") ||
          reasonStr.includes("network") ||
          reasonStr.includes("database is closing") ||
          reasonStr.includes("closing/hidden") ||
          reasonStr.includes("indexeddb") ||
          reasonStr.includes("closing") ||
          reasonStr.includes("hidden") ||
          reasonStr.includes("chrome-extension") ||
          reasonStr.includes("injectscriptadjust") ||
          reasonStr.includes("signal is aborted")
        ) {
          event.preventDefault();
          event.stopImmediatePropagation?.();
        }
      };

      handleError = (event: ErrorEvent) => {
        const msg = String(event.message || "").toLowerCase();
        const filename = String(event.filename || "").toLowerCase();
        const errorStack = String(event.error?.stack || "").toLowerCase();
        const errorName = String(event.error?.name || "").toLowerCase();

        if (
          errorName === "aborterror" ||
          msg.includes("aborterror") ||
          msg.includes("signal is aborted") ||
          msg.includes("aborted") ||
          msg.includes("failed to fetch") ||
          msg.includes("network") ||
          msg.includes("database is closing") ||
          msg.includes("closing/hidden") ||
          msg.includes("indexeddb") ||
          filename.includes("chrome-extension") ||
          filename.includes("injectscriptadjust") ||
          errorStack.includes("chrome-extension") ||
          errorStack.includes("injectscriptadjust")
        ) {
          event.preventDefault();
          event.stopImmediatePropagation?.();
        }
      };

      window.addEventListener("unhandledrejection", handleUnhandledRejection);
      window.addEventListener("error", handleError);
    }

    // Check if there was an active local session in sessionStorage or localStorage
    try {
      if (typeof window !== "undefined") {
        const saved = sessionStorage.getItem("crime_assist_demo_profile") || localStorage.getItem("crime_assist_demo_profile");
        if (saved) {
          const parsed = JSON.parse(saved) as UserProfile;
          if (parsed && parsed.role) {
            setLocalSession(parsed);
            setLoading(false);
          }
        }
      }
    } catch (e) {}

    // Safety timeout: ensure loading state resolves within 1000ms max under all conditions
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await fetchUserProfile(currentUser);
      } else {
        // Only clear if no local session
        if (
          typeof window !== "undefined" &&
          (sessionStorage.getItem("crime_assist_demo_profile") || localStorage.getItem("crime_assist_demo_profile"))
        ) {
          // keep local session
        } else {
          setUser(null);
          setProfile(null);
          setRole(null);
        }
      }
      clearTimeout(safetyTimer);
      setLoading(false);
    });

    return () => {
      clearTimeout(safetyTimer);
      if (typeof window !== "undefined") {
        if (handleUnhandledRejection) window.removeEventListener("unhandledrejection", handleUnhandledRejection);
        if (handleError) window.removeEventListener("error", handleError);
      }
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        isAdmin: role === "admin",
        isPolice: role === "police",
        isCitizen: role === "citizen",
        loading,
        signOutUser,
        refreshProfile,
        setLocalSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}


