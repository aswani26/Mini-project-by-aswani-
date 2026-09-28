let adminAuth: any = null;
let adminDb: any = null;
let adminStorage: any = null;

try {
  // eval('require') prevents Webpack static bundling errors for Node-only modules
  const req = typeof window === "undefined" ? eval("require") : null;
  if (req) {
    const admin = req("firebase-admin");
    if (admin && admin.apps) {
      if (!admin.apps.length) {
        const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY
          ? process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n")
          : undefined;
        const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
        const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

        if (privateKey && clientEmail && projectId) {
          admin.initializeApp({
            credential: admin.credential.cert({
              projectId,
              clientEmail,
              privateKey,
            }),
            storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
          });
        }
      }

      if (admin.apps.length) {
        adminAuth = admin.auth();
        adminDb = admin.firestore();
        adminStorage = admin.storage();
      }
    }
  }
} catch (e) {
  // Safe runtime/build fallback
}

export { adminAuth, adminDb, adminStorage };
