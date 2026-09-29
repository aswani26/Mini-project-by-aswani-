import { Complaint } from "../types";
import { initialComplaints } from "./mockStore";
import { db } from "./firebase";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";

const STORAGE_KEY = "crime_assist_global_complaints_store";

/**
 * Sanitizes a document ID string for Firestore paths to prevent path-segment splitting caused by slashes.
 */
export function safeDocId(id: string): string {
  if (!id) return "unknown_id";
  return id.replace(/\//g, "-").trim();
}

/**
 * Retrieves the unified global list of FIR & CSR complaints across Citizen, Admin, and Police pages.
 */
export function getGlobalComplaints(): Complaint[] {
  if (typeof window === "undefined") {
    return initialComplaints;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Complaint[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Synchronize in-memory initialComplaints array
        initialComplaints.length = 0;
        initialComplaints.push(...parsed);
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Failed to load complaints from storage:", e);
  }

  // Fallback to initial mockStore dataset
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialComplaints));
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(initialComplaints));
  } catch (e) {}

  return initialComplaints;
}

/**
 * Saves or prepends a new citizen-submitted complaint.
 */
export function addGlobalComplaint(newComplaint: Complaint): Complaint[] {
  const current = getGlobalComplaints();
  
  // Prevent duplicate additions by ID
  const exists = current.some((c) => c.id === newComplaint.id);
  const updatedList = exists
    ? current.map((c) => (c.id === newComplaint.id ? newComplaint : c))
    : [newComplaint, ...current];

  // Sync memory & storage
  initialComplaints.length = 0;
  initialComplaints.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      window.dispatchEvent(new CustomEvent("crime_assist_complaint_updated"));
    } catch (e) {}
  }

  // Non-blocking Firestore async write (clean undefined fields to prevent SDK errors)
  if (db && newComplaint.id) {
    try {
      const sanitized = JSON.parse(JSON.stringify(newComplaint));
      setDoc(doc(db, "complaints", safeDocId(newComplaint.id)), sanitized, { merge: true }).catch((err) => {
        console.warn("Firestore background complaint write note:", err);
      });
    } catch (e) {}
  }

  return updatedList;
}

/**
 * Updates a specific case (e.g. Admin assigning police officer, or Police updating investigation status).
 */
export function updateGlobalComplaint(complaintId: string, updates: Partial<Complaint>): Complaint[] {
  const current = getGlobalComplaints();
  const updatedList = current.map((c) => {
    if (c.id === complaintId) {
      return {
        ...c,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
    }
    return c;
  });

  // Sync memory & storage
  initialComplaints.length = 0;
  initialComplaints.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      window.dispatchEvent(new CustomEvent("crime_assist_complaint_updated"));
    } catch (e) {}
  }

  // Non-blocking Firestore async update
  if (db && complaintId) {
    const updatedTarget = updatedList.find((c) => c.id === complaintId);
    if (updatedTarget) {
      try {
        const sanitized = JSON.parse(JSON.stringify(updatedTarget));
        setDoc(doc(db, "complaints", safeDocId(complaintId)), sanitized, { merge: true }).catch((err) => {
          console.warn("Firestore background complaint update note:", err);
        });
      } catch (e) {}
    }
  }

  return updatedList;
}

/**
 * Assigns or reassigns a police officer to a complaint/FIR, maintaining assignment history.
 */
export function assignPoliceOfficerToComplaint(
  complaintId: string,
  officer: { id: string; policeId?: string; badgeNumber?: string; name: string; rank?: string },
  adminInfo: { uid?: string; name?: string; email?: string }
): Complaint[] {
  const current = getGlobalComplaints();
  const nowIso = new Date().toISOString();
  const officerIdStr = officer.policeId || officer.badgeNumber || officer.id;

  const updatedList = current.map((c) => {
    if (c.id === complaintId) {
      const history = Array.isArray(c.assignmentHistory) ? [...c.assignmentHistory] : [];
      history.unshift({
        officerId: officerIdStr,
        officerName: officer.name,
        assignedAt: nowIso,
        assignedBy: adminInfo.name || adminInfo.email || "System Admin",
      });

      return {
        ...c,
        assignedOfficerId: officerIdStr,
        assignedOfficerName: officer.name,
        assignedAt: nowIso,
        assignedBy: adminInfo.name || adminInfo.email || "System Admin",
        assignmentStatus: "ASSIGNED" as const,
        status: c.status === "Pending" ? "Assigned" : c.status,
        assignmentHistory: history,
        updatedAt: nowIso,
      };
    }
    return c;
  });

  // Sync memory & storage
  initialComplaints.length = 0;
  initialComplaints.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    } catch (e) {}
  }

  // Non-blocking Firestore async update
  if (db && complaintId) {
    const updatedTarget = updatedList.find((c) => c.id === complaintId);
    if (updatedTarget) {
      setDoc(doc(db, "complaints", safeDocId(complaintId)), updatedTarget, { merge: true }).catch((err) => {
        console.warn("Firestore assignment write note:", err);
      });
    }
  }

  return updatedList;
}

/**
 * Appends an officer investigation timeline update to a FIR case.
 */
export function addInvestigationUpdateToComplaint(
  complaintId: string,
  updateItem: {
    officerId: string;
    officerName: string;
    message: string;
    isPublic?: boolean;
  }
): Complaint[] {
  const current = getGlobalComplaints();
  const nowIso = new Date().toISOString();

  const updatedList = current.map((c) => {
    if (c.id === complaintId) {
      const timeline = Array.isArray(c.investigationTimeline) ? [...c.investigationTimeline] : [];
      timeline.unshift({
        id: `update_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        caseId: complaintId,
        officerId: updateItem.officerId,
        officerName: updateItem.officerName,
        message: updateItem.message,
        createdAt: nowIso,
        isPublic: updateItem.isPublic ?? true,
      });

      return {
        ...c,
        investigationTimeline: timeline,
        updatedAt: nowIso,
      };
    }
    return c;
  });

  // Sync memory & storage
  initialComplaints.length = 0;
  initialComplaints.push(...updatedList);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    } catch (e) {}
  }

  // Non-blocking Firestore async update
  if (db && complaintId) {
    const updatedTarget = updatedList.find((c) => c.id === complaintId);
    if (updatedTarget) {
      setDoc(doc(db, "complaints", safeDocId(complaintId)), updatedTarget, { merge: true }).catch((err) => {
        console.warn("Firestore timeline update note:", err);
      });
    }
  }

  return updatedList;
}

/**
 * Filters complaints specifically assigned to a logged-in Police Officer.
 */
export function getOfficerAssignedComplaints(officer: {
  uid?: string;
  officerId?: string;
  badgeNumber?: string;
  name?: string;
  role?: string;
}): Complaint[] {
  const all = getGlobalComplaints();

  // If user is Admin, allow viewing all cases
  if (officer.role === "admin") {
    return all;
  }

  const officerNameClean = (officer.name || "").toLowerCase().trim();
  const officerUid = (officer.uid || "").toLowerCase().trim();
  const officerId = (officer.officerId || "").toLowerCase().trim();
  const badgeNum = (officer.badgeNumber || "").toLowerCase().trim();

  return all.filter((c) => {
    if (!c.assignedOfficerId && !c.assignedOfficerName) return false;

    const assignedId = (c.assignedOfficerId || "").toLowerCase().trim();
    const assignedName = (c.assignedOfficerName || "").toLowerCase().trim();

    // Strict Officer Ownership Match by ID or Name
    const matchesId =
      (officerUid && (assignedId === officerUid || assignedId.includes(officerUid))) ||
      (officerId && (assignedId === officerId || assignedId.includes(officerId))) ||
      (badgeNum && (assignedId === badgeNum || assignedId.includes(badgeNum)));

    const matchesName =
      officerNameClean.length > 2 &&
      (assignedName.includes(officerNameClean) || officerNameClean.includes(assignedName));

    return matchesId || matchesName;
  });
}

/**
 * Formats a case ID as DD/MM fir or DD/MM csr (e.g. "19/01 fir" or "19/01 csr").
 */
export function formatCaseId(
  item?: Partial<Complaint> | string | null,
  fallbackType?: string,
  fallbackCreatedAt?: string
): string {
  if (!item) return "N/A";

  let rawId = typeof item === "string" ? item : item.id || "";
  let caseType = (typeof item === "object" && item?.type ? item.type : fallbackType || "FIR").toLowerCase();
  let dateObj: Date | null = null;

  // 1. If rawId matches DD/MM or DD-MM fir/csr pattern:
  // e.g. "19/01 fir", "19-01_csr_9482", "19-01 csr-1234", "19/01 fir-01", etc.
  const dateTypeRegex = /^(\d{2})[\/\-_](\d{2})[\s\-_]*(fir|csr)/i;
  const match = rawId.match(dateTypeRegex);
  if (match) {
    const [, ddPart, mmPart, typePart] = match;
    return `${ddPart}/${mmPart} ${typePart.toLowerCase()}`;
  }

  // 2. Try to get Date from createdAt property if object
  const createdAtVal = typeof item === "object" ? item.createdAt || fallbackCreatedAt : fallbackCreatedAt;
  if (createdAtVal) {
    const d = new Date(createdAtVal);
    if (!isNaN(d.getTime())) {
      dateObj = d;
    }
  }

  // 3. If no valid date yet, try parsing timestamp from rawId (e.g. cmp_1789885595726)
  if (!dateObj && rawId) {
    const numbersOnly = rawId.replace(/\D/g, "");
    if (numbersOnly.length >= 10) {
      let ts = parseInt(numbersOnly, 10);
      if (numbersOnly.length === 10) ts *= 1000;
      const d = new Date(ts);
      if (!isNaN(d.getTime()) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) {
        dateObj = d;
      }
    }
  }

  // 4. Fallback to current date if none parsed
  if (!dateObj) {
    dateObj = new Date();
  }

  const dd = String(dateObj.getDate()).padStart(2, "0");
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");

  return `${dd}/${mm} ${caseType}`;
}

/**
 * Generates a slash-free case ID matching format DD-MM_type_suffix (e.g., "19-01_fir_9482").
 */
export function generateCaseId(type: "FIR" | "CSR" | string = "FIR", date: Date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const t = type.toLowerCase();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${dd}-${mm}_${t}_${randomSuffix}`;
}

/**
 * Formats a short, user-friendly Citizen Registration ID:
 * First 3 characters of name (uppercase) + login/registration date (DDMM)
 * E.g., for user "sruthi" on 29/09 -> "SRU-2909"
 */
export function formatUserRegId(
  name?: string | null,
  loginDate?: string | Date | null
): string {
  const cleanName = (name || "CITIZEN").replace(/[^a-zA-Z0-9]/g, "").trim();
  const prefix = (cleanName.slice(0, 3) || "CIT").toUpperCase().padEnd(3, "X");

  let d = new Date();
  if (loginDate) {
    const parsed = new Date(loginDate);
    if (!isNaN(parsed.getTime())) {
      d = parsed;
    }
  }

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");

  return `${prefix}-${dd}${mm}`;
}

