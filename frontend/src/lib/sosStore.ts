import { SOSAlert } from "../types";
import { initialSOSAlerts } from "./mockStore";
import { db } from "./firebase";
import { doc, setDoc } from "firebase/firestore";
import { safeDocId } from "./complaintStore";

const STORAGE_KEY = "crime_assist_global_sos_alerts_store";

/**
 * Retrieves the global list of active and resolved Emergency SOS alerts.
 */
export function getGlobalSOSAlerts(): SOSAlert[] {
  if (typeof window === "undefined") {
    return initialSOSAlerts;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as SOSAlert[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialSOSAlerts.length = 0;
        initialSOSAlerts.push(...parsed);
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Failed to load SOS alerts from storage:", e);
  }

  // Fallback to initial dataset
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialSOSAlerts));
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(initialSOSAlerts));
  } catch (e) {}

  return initialSOSAlerts;
}

/**
 * Adds a new active Emergency SOS alert.
 */
export function addGlobalSOSAlert(newSOS: SOSAlert): SOSAlert[] {
  const current = getGlobalSOSAlerts();
  
  // Prevent rapid duplicate additions by ID
  const exists = current.some((s) => s.id === newSOS.id);
  const updatedList = exists
    ? current.map((s) => (s.id === newSOS.id ? newSOS : s))
    : [newSOS, ...current];

  // Sync memory & storage
  initialSOSAlerts.length = 0;
  initialSOSAlerts.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    } catch (e) {}
  }
  // Background Firestore async write
  if (db && newSOS.id) {
  setDoc(doc(db, "sosAlerts", safeDocId(newSOS.id)), newSOS, { merge: true }).catch((err) => {
    console.warn("Firestore background SOS write note:", err);
  });
}

  return updatedList;
}

/**
 * Marks an active Emergency SOS alert as Solved / Resolved.
 */
export function resolveGlobalSOSAlert(
  sosId: string,
  adminDetails: { name: string; email: string; uid?: string }
): SOSAlert[] {
  const current = getGlobalSOSAlerts();
  const nowIso = new Date().toISOString();

  const updatedList = current.map((s) => {
    if (s.id === sosId) {
      return {
        ...s,
        status: "Resolved" as const,
        resolvedAt: nowIso,
        resolvedBy: adminDetails.uid || adminDetails.email || "Admin",
        resolvedByName: adminDetails.name || "Police Control Room",
        resolvedByEmail: adminDetails.email || "admin@police.gov.in",
      };
    }
    return s;
  });

  // Sync memory & storage
  initialSOSAlerts.length = 0;
  initialSOSAlerts.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    } catch (e) {}
  }

  // Background Firestore update
  if (db && sosId) {
    const updatedTarget = updatedList.find((s) => s.id === sosId);
    if (updatedTarget) {
      setDoc(doc(db, "sosAlerts", safeDocId(sosId)), updatedTarget, { merge: true }).catch((err) => {
        console.warn("Firestore background SOS update note:", err);
      });
    }
  }

  return updatedList;
}
