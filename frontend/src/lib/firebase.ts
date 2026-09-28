import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, initializeFirestore, memoryLocalCache, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAJJL094XHQMMmdUNog68Xt5MKlZSNjuiE",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "crime-reporting--system.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "crime-reporting--system",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "crime-reporting--system.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "692941737972",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:692941737972:web:55e48a9ec25704f73a73a1",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-6L0XBPK2V0",
};

// Centralized Singleton Firebase App Initialization
const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);

// Use initializeFirestore with memoryLocalCache to avoid IndexedDB lock and "Database is closing/hidden" errors across Next.js HMR/SSR cycles
export const db: Firestore = (() => {
  try {
    return initializeFirestore(app, {
      localCache: memoryLocalCache(),
    });
  } catch (e) {
    return getFirestore(app);
  }
})();

export const storage: FirebaseStorage = getStorage(app);

export default app;

