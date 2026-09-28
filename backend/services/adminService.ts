import { adminAuth, adminDb } from "../config/firebase-admin";

export interface CreatePoliceOfficerParams {
  email: string;
  password: string;
  name: string;
  badgeNumber: string;
  officerId?: string;
  rank: string;
  stationName: string;
  stationAddress?: string;
  phone?: string;
}

export class AdminService {
  /**
   * Create a new Police Officer Firebase Auth account and Firestore user document
   */
  static async createPoliceOfficer(params: CreatePoliceOfficerParams) {
    if (!adminAuth || !adminDb) {
      throw new Error("Firebase Admin SDK is not configured.");
    }

    const generatedOfficerId =
      params.officerId ||
      (params.badgeNumber?.startsWith("POL-")
        ? params.badgeNumber
        : `POL-2026-${params.badgeNumber.padStart(4, "0").slice(-4)}`);

    // 1. Create auth user in Firebase Authentication
    const userRecord = await adminAuth.createUser({
      email: params.email,
      password: params.password,
      displayName: params.name,
      phoneNumber: params.phone || undefined,
    });

    // 2. Set custom user claims for role
    await adminAuth.setCustomUserClaims(userRecord.uid, { role: "police" });

    // 3. Create document in users collection with mustChangePassword = true (NO plaintext password)
    const userDoc = {
      uid: userRecord.uid,
      officerId: generatedOfficerId,
      policeId: generatedOfficerId,
      name: params.name,
      email: params.email,
      role: "police",
      phone: params.phone || "",
      badgeNumber: params.badgeNumber,
      rank: params.rank,
      stationName: params.stationName,
      stationAddress: params.stationAddress || "",
      isActive: true,
      status: "Active",
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await adminDb.collection("users").doc(userRecord.uid).set(userDoc);
    await adminDb.collection("police_officers").doc(userRecord.uid).set(userDoc);

    return { uid: userRecord.uid, user: userDoc };
  }

  /**
   * Fetch system-wide KPI metrics for Admin Dashboard
   */
  static async getSystemMetrics() {
    if (!adminDb) {
      return { totalComplaints: 0, totalFIRs: 0, totalCSRs: 0, pendingCount: 0, investigatingCount: 0, resolvedCount: 0 };
    }

    const complaintsSnapshot = await adminDb.collection("complaints").get();
    const incidentsSnapshot = await adminDb.collection("incidents").get();

    let pendingCount = 0;
    let investigatingCount = 0;
    let resolvedCount = 0;
    let totalCSRs = 0;
    let totalFIRs = incidentsSnapshot.size;

    complaintsSnapshot.forEach((doc: any) => {
      const data = doc.data();
      if (data.type === "CSR") totalCSRs++;
      if (data.status === "Pending" || data.status === "Submitted") pendingCount++;
      if (data.status === "Investigating" || data.status === "Under Review") investigatingCount++;
      if (data.status === "Resolved" || data.status === "Closed") resolvedCount++;
    });

    return {
      totalComplaints: complaintsSnapshot.size + incidentsSnapshot.size,
      totalFIRs,
      totalCSRs,
      pendingCount,
      investigatingCount,
      resolvedCount,
    };
  }
}
