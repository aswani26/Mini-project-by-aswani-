import { adminDb } from "../config/firebase-admin";

export class IncidentService {
  /**
   * Helper to generate standardized FIR numbers (e.g. FIR-2026-A8F2-9012)
   */
  static generateFIRNumber(): string {
    const year = new Date().getFullYear();
    const part1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const part2 = Math.floor(1000 + Math.random() * 9000);
    return `FIR-${year}-${part1}-${part2}`;
  }

  /**
   * Add chronological timeline log entry for a case
   */
  static async addCaseLog(params: {
    complaintId: string;
    text: string;
    authorId: string;
    authorName: string;
    authorRole: "police" | "admin";
    isPublic?: boolean;
  }) {
    if (!adminDb) return null;

    const logData = {
      ...params,
      isPublic: params.isPublic ?? true,
      timestamp: new Date().toISOString(),
    };

    const docRef = await adminDb.collection("case_logs").add(logData);
    return { id: docRef.id, ...logData };
  }
}
