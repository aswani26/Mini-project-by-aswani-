import { adminDb } from "../config/firebase-admin";

export class SOSService {
  /**
   * Register a new Emergency SOS alert
   */
  static async triggerSOS(citizenId: string, latitude: number, longitude: number) {
    if (!adminDb) return null;

    const alertData = {
      citizenId,
      location: {
        latitude,
        longitude,
      },
      status: "Active",
      timestamp: new Date().toISOString(),
    };

    const ref = await adminDb.collection("sos_alerts").add(alertData);
    return { id: ref.id, ...alertData };
  }

  /**
   * Resolve an active SOS alert
   */
  static async resolveSOS(alertId: string, officerUid: string) {
    if (!adminDb) return false;

    await adminDb.collection("sos_alerts").doc(alertId).update({
      status: "Resolved",
      resolvedBy: officerUid,
      resolvedAt: new Date().toISOString(),
    });

    return true;
  }
}
