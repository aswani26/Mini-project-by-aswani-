/**
 * ============================================================================
 * FIREBASE TEST ACCOUNTS SEED SCRIPT (Firebase Admin SDK)
 * ============================================================================
 * 
 * This script creates or updates 3 standard test accounts in Firebase Authentication
 * and provisions their corresponding user profile documents in the Firestore `users` collection:
 * 
 *   1. Citizen -> citizen@test.com  (Password: Test@123456)
 *   2. Police  -> police@test.com   (Password: Test@123456)
 *   3. Admin   -> admin@test.com    (Password: Test@123456)
 * 
 * ----------------------------------------------------------------------------
 * HOW TO RUN LOCALLY:
 * ----------------------------------------------------------------------------
 * Option A (Service Account JSON file - Recommended):
 *   1. Download your Service Account Private Key from Firebase Console:
 *      Project Settings -> Service Accounts -> "Generate New Private Key".
 *   2. Save the downloaded JSON file as `serviceAccountKey.json` inside this `scripts` directory
 *      (or at the project root).
 *   3. Run:
 *      npm run seed:users
 *      (or: node scripts/seed-users.js)
 * 
 * Option B (Environment Variables in frontend/.env.local):
 *   Set the following variables in `frontend/.env.local`:
 *      NEXT_PUBLIC_FIREBASE_PROJECT_ID="crime-reporting--system"
 *      FIREBASE_ADMIN_CLIENT_EMAIL="firebase-adminsdk-...@crime-reporting--system.iam.gserviceaccount.com"
 *      FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
 *   Then run:
 *      npm run seed:users
 * ============================================================================
 */

const fs = require("fs");
const path = require("path");

// Automatically resolve firebase-admin from root or frontend/node_modules
let admin;
try {
  admin = require("firebase-admin");
} catch (e) {
  try {
    admin = require(path.join(__dirname, "..", "frontend", "node_modules", "firebase-admin"));
  } catch (err) {
    console.error("\n[ERROR] 'firebase-admin' package not found.");
    console.error("Please run 'npm install firebase-admin' or 'npm install' inside the frontend directory.\n");
    process.exit(1);
  }
}

// ----------------------------------------------------------------------------
// 1. Initialize Firebase Admin SDK
// ----------------------------------------------------------------------------
function initializeFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  const localKeyPath = path.join(__dirname, "serviceAccountKey.json");
  const rootKeyPath = path.join(__dirname, "..", "serviceAccountKey.json");

  // Check for local serviceAccountKey.json
  if (fs.existsSync(localKeyPath)) {
    console.log(`[INIT] Using service account key from: ${localKeyPath}`);
    const serviceAccount = require(localKeyPath);
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } else if (fs.existsSync(rootKeyPath)) {
    console.log(`[INIT] Using service account key from: ${rootKeyPath}`);
    const serviceAccount = require(rootKeyPath);
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }

  // Check for environment variables (load from frontend/.env.local if present)
  const envPath = path.join(__dirname, "..", "frontend", ".env.local");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    envContent.split("\n").forEach((line) => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        let key = match[1];
        let value = match[2] || "";
        value = value.trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "crime-reporting--system";
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  if (privateKey && clientEmail && !privateKey.includes("...")) {
    privateKey = privateKey.replace(/\\n/g, "\n");
    console.log(`[INIT] Using credentials from environment variables for project: ${projectId}`);
    return admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  // Fallback: Application Default Credentials (gcloud / ADC)
  try {
    console.log(`[INIT] Attempting Application Default Credentials for project: ${projectId}`);
    return admin.initializeApp({
      projectId,
    });
  } catch (err) {
    console.error("\n[ERROR] Could not initialize Firebase Admin SDK.");
    console.error("Please place a 'serviceAccountKey.json' in the scripts/ folder or configure FIREBASE_ADMIN credentials.\n");
    process.exit(1);
  }
}

// ----------------------------------------------------------------------------
// 2. Test & Demo Users Definition
// ----------------------------------------------------------------------------
const DEFAULT_PASSWORD =
  process.env.DEMO_ACCOUNTS_PASSWORD ||
  process.env.NEXT_PUBLIC_DEMO_PASSWORD ||
  "Demo@123456";

const TEST_USERS = [
  // Primary Administrator Demo Account
  {
    email: "admin@demo.com",
    password: "Admin@12345",
    displayName: "System Administrator",
    role: "admin",
    phone: "+91 9876500000",
    profileData: {
      fullName: "System Administrator",
      name: "System Administrator",
      department: "Public Safety & Law Enforcement Administration",
      isActive: true,
    },
  },
  // Official Demo Accounts
  {
    email: "admin.demo@example.com",
    password: process.env.ADMIN_DEMO_PASSWORD || DEFAULT_PASSWORD,
    displayName: "Master Administrator",
    role: "admin",
    phone: "+91 9876500000",
    profileData: {
      fullName: "Master Administrator",
      name: "Master Administrator",
      department: "Public Safety & Law Enforcement Administration",
      isActive: true,
    },
  },
  {
    email: "police.demo@example.com",
    password: process.env.POLICE_DEMO_PASSWORD || DEFAULT_PASSWORD,
    displayName: "Insp. Vikram Sharma (Police)",
    role: "police",
    phone: "+91 9876500001",
    profileData: {
      fullName: "Insp. Vikram Sharma",
      name: "Insp. Vikram Sharma",
      badgeNumber: "POL-704",
      rank: "Sub-Inspector",
      stationName: "Central Town Police Station",
      stationAddress: "Police Headquarters, Main Avenue",
      isActive: true,
    },
  },
  {
    email: "citizen.demo@example.com",
    password: process.env.CITIZEN_DEMO_PASSWORD || DEFAULT_PASSWORD,
    displayName: "Rajesh Kumar (Citizen)",
    role: "citizen",
    phone: "+91 9876543210",
    profileData: {
      fullName: "Rajesh Kumar",
      name: "Rajesh Kumar",
      age: 32,
      gender: "Male",
      bloodGroup: "O+",
      address: "12/A Civil Station Road, Central Ward",
      emergencyContactName: "Pooja Kumar",
      emergencyContactPhone: "+91 9876543211",
    },
  },

  // Legacy Test Accounts
  {
    email: "citizen@test.com",
    password: DEFAULT_PASSWORD,
    displayName: "Rajesh Kumar (Citizen)",
    role: "citizen",
    phone: "+91 9876543210",
    profileData: {
      fullName: "Rajesh Kumar",
      name: "Rajesh Kumar",
      age: 32,
      gender: "Male",
      bloodGroup: "O+",
      address: "12/A Civil Station Road, Central Ward",
      emergencyContactName: "Pooja Kumar",
      emergencyContactPhone: "+91 9876543211",
    },
  },
  {
    email: "police@test.com",
    password: DEFAULT_PASSWORD,
    displayName: "Insp. Vikram Sharma (Police)",
    role: "police",
    phone: "+91 9876500001",
    profileData: {
      fullName: "Insp. Vikram Sharma",
      name: "Insp. Vikram Sharma",
      badgeNumber: "POL-704",
      rank: "Sub-Inspector",
      stationName: "Central Town Police Station",
      stationAddress: "Police Headquarters, Main Avenue",
      isActive: true,
    },
  },
  {
    email: "admin@test.com",
    password: DEFAULT_PASSWORD,
    displayName: "Master Administrator",
    role: "admin",
    phone: "+91 9876500000",
    profileData: {
      fullName: "Master Administrator",
      name: "Master Administrator",
      department: "Public Safety & Law Enforcement Administration",
      isActive: true,
    },
  },
];


// ----------------------------------------------------------------------------
// 3. Main Seeding Logic
// ----------------------------------------------------------------------------
async function seedUsers() {
  console.log("\n============================================================");
  console.log("  CRIME REPORTING SYSTEM — TEST ACCOUNTS PROVISIONING");
  console.log("============================================================\n");

  initializeFirebaseAdmin();

  const auth = admin.auth();
  const db = admin.firestore();
  const summaryTable = [];

  for (const testUser of TEST_USERS) {
    let userRecord;
    let isNewUser = false;

    // A. Check if User Already Exists in Firebase Authentication
    try {
      userRecord = await auth.getUserByEmail(testUser.email);
      console.log(`[AUTH] User already exists: ${testUser.email} (UID: ${userRecord.uid})`);

      // Update password & displayName
      await auth.updateUser(userRecord.uid, {
        password: testUser.password,
        displayName: testUser.displayName,
      });
      console.log(`  -> Password and display name refreshed`);
    } catch (error) {
      if (error.code === "auth/user-not-found") {
        // Create new user in Firebase Auth
        userRecord = await auth.createUser({
          email: testUser.email,
          password: testUser.password,
          displayName: testUser.displayName,
          emailVerified: true,
        });
        isNewUser = true;
        console.log(`[AUTH] Created new user: ${testUser.email} (UID: ${userRecord.uid})`);
      } else {
        console.error(`[ERROR] Auth check failed for ${testUser.email}:`, error.message);
        continue;
      }
    }

    // B. Set Custom User Claims for Role-Based Access Control
    try {
      await auth.setCustomUserClaims(userRecord.uid, { role: testUser.role });
      console.log(`  -> Set custom user claim: { role: '${testUser.role}' }`);
    } catch (claimErr) {
      console.warn(`  -> Warning: Could not set custom claims:`, claimErr.message);
    }

    // C. Write / Update Document in Firestore `users/{uid}`
    const userDocRef = db.collection("users").doc(userRecord.uid);
    const userDocData = {
      uid: userRecord.uid,
      email: testUser.email,
      role: testUser.role,
      fullName: testUser.profileData.fullName,
      name: testUser.profileData.name,
      ...testUser.profileData,
      updatedAt: new Date().toISOString(),
    };

    if (isNewUser) {
      userDocData.createdAt = new Date().toISOString();
      await userDocRef.set(userDocData);
    } else {
      await userDocRef.set(userDocData, { merge: true });
    }
    console.log(`  -> Firestore document synchronized at: users/${userRecord.uid}`);

    summaryTable.push({
      Role: testUser.role.toUpperCase(),
      Email: testUser.email,
      Password: testUser.password,
      "Target Dashboard": `/${testUser.role}`,
      "Firebase UID": userRecord.uid,
      Status: isNewUser ? "Created (New)" : "Updated (Synced)",
    });
  }

  // ----------------------------------------------------------------------------
  // 4. Output Summary Table
  // ----------------------------------------------------------------------------
  console.log("\n============================================================");
  console.log("  PROVISIONING COMPLETE — CREDENTIALS SUMMARY TABLE");
  console.log("============================================================\n");
  console.table(summaryTable);
  console.log("\nYou can now sign in at http://localhost:3000/login using any of the credentials above.\n");
}

// Execute
seedUsers().catch((err) => {
  console.error("\n[FATAL ERROR] Script execution failed:", err);
  process.exit(1);
});
