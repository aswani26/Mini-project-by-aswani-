/**
 * Validation Schemas & Column-by-Column Validators
 * Enforces strict validation rules for Citizen, KYC, Report, FIR, and CSR modules.
 */

// ==================== REGEX & HELPER CONSTANTS ====================
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const AADHAAR_REGEX = /^\d{12}$/;
export const PAN_REGEX = /^[A-Z]{5}\d{4}[A-Z]{1}$/;
export const PASSPORT_REGEX = /^[A-Z]{1}\d{7}$/;
export const VOTER_ID_REGEX = /^[A-Z]{3}\d{7}$/;
export const DRIVING_LICENSE_REGEX = /^[A-Z]{2}\d{13}$/;

// Allowed Dropdown Option Enums
export const ALLOWED_USER_ROLES = ["citizen", "police", "admin"] as const;
export const ALLOWED_GENDERS = ["Male", "Female", "Other", "Prefer not to say"] as const;
export const ALLOWED_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const ALLOWED_ID_TYPES = ["Aadhaar", "PAN Card", "Passport", "Voter ID", "Driving License"] as const;
export const ALLOWED_REPORT_TYPES = ["FIR", "CSR"] as const;
export const ALLOWED_POLICE_STATIONS = [
  "Central Town Police Station",
  "North Division Police Station",
  "South Coastal Police Station",
  "East Highway Police Station",
  "West Suburban Police Station",
  "Metro Cyber Crime Cell",
] as const;
export const ALLOWED_CATEGORIES = [
  "Theft & Burglary",
  "Cyber Crime",
  "Physical Assault",
  "Fraud & Financial Scam",
  "Harassment / Stalking",
  "Lost Property",
  "Public Nuisance & Neighborhood Dispute",
  "Traffic / Vehicle Incident",
  "Lost Article / Misplaced Property",
  "Misplaced ID / Passport / Driver License",
  "Public Nuisance & Neighborhood Noise",
  "Minor Financial Dispute / Advance Money",
  "General CSR Petition & Information",
  "Other",
] as const;

export const ALLOWED_PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const ALLOWED_COMPLAINT_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Assigned",
  "Under Investigation",
  "Investigation Completed",
  "In Progress",
  "Investigating",
  "Resolved",
  "Closed",
  "Submitted",
] as const;

// ==================== DATE HELPER ====================
/**
 * Checks if a given date string (YYYY-MM-DD) is valid and not in the future (Date <= Today).
 */
export function validatePastOrTodayDate(dateStr: string): { isValid: boolean; error?: string } {
  if (!dateStr || !dateStr.trim()) {
    return { isValid: false, error: "Date is required." };
  }

  const selectedDate = new Date(dateStr);
  if (isNaN(selectedDate.getTime())) {
    return { isValid: false, error: "Invalid date format." };
  }

  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of today

  if (selectedDate > today) {
    return { isValid: false, error: "Date cannot be in the future (Must be today or past)." };
  }

  return { isValid: true };
}

// ==================== MODULE 1: CITIZEN VALIDATORS ====================
export const validateCitizenColumn = {
  name: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Name is required." };
    if (trimmed.length < 2) return { isValid: false, error: "Name must be at least 2 characters long." };
    if (!/^[a-zA-Z\s.'-]+$/.test(trimmed)) return { isValid: false, error: "Name contains invalid characters." };
    return { isValid: true };
  },

  email: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim().toLowerCase();
    if (!trimmed) return { isValid: false, error: "Email is required." };
    if (!EMAIL_REGEX.test(trimmed)) return { isValid: false, error: "Please enter a valid email address." };
    return { isValid: true };
  },

  password: (value: string): { isValid: boolean; error?: string } => {
    if (!value) return { isValid: false, error: "Password is required." };
    if (value.length < 6) return { isValid: false, error: "Password must be at least 6 characters long." };
    return { isValid: true };
  },

  confirmPassword: (password: string, confirmPassword: string): { isValid: boolean; error?: string } => {
    if (!confirmPassword) return { isValid: false, error: "Please confirm your password." };
    if (password !== confirmPassword) return { isValid: false, error: "Passwords do not match." };
    return { isValid: true };
  },

  role: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_USER_ROLES.includes(value as any)) {
      return { isValid: false, error: `Invalid role option. Allowed options: ${ALLOWED_USER_ROLES.join(", ")}` };
    }
    return { isValid: true };
  },
};

// ==================== MODULE 2: KYC VALIDATORS ====================
export const validateKycColumn = {
  fullName: (value: string) => validateCitizenColumn.name(value),
  email: (value: string) => validateCitizenColumn.email(value),

  phone: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Mobile number is required for KYC." };
    if (!INDIAN_PHONE_REGEX.test(trimmed)) {
      return { isValid: false, error: "Please enter a valid 10-digit mobile number." };
    }
    return { isValid: true };
  },

  dob: (value: string): { isValid: boolean; error?: string } => {
    const res = validatePastOrTodayDate(value);
    if (!res.isValid) return res;

    const dobDate = new Date(value);
    const today = new Date();
    let age = today.getFullYear() - dobDate.getFullYear();
    const m = today.getMonth() - dobDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) age--;

    if (age < 0) return { isValid: false, error: "Date of Birth cannot be in the future." };
    return { isValid: true };
  },

  gender: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_GENDERS.includes(value as any)) {
      return { isValid: false, error: `Invalid gender selected. Must be one of: ${ALLOWED_GENDERS.join(", ")}` };
    }
    return { isValid: true };
  },

  parentSpouseName: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (trimmed && !/^[a-zA-Z\s.'-]+$/.test(trimmed)) {
      return { isValid: false, error: "Parent/Spouse Name contains invalid characters." };
    }
    return { isValid: true };
  },

  occupation: (value: string): { isValid: boolean; error?: string } => {
    return { isValid: true };
  },

  residentialAddress: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Residential Address is required." };
    if (trimmed.length < 5) return { isValid: false, error: "Residential Address must be at least 5 characters long." };
    return { isValid: true };
  },

  permanentAddress: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Permanent Address is required." };
    if (trimmed.length < 5) return { isValid: false, error: "Permanent Address must be at least 5 characters long." };
    return { isValid: true };
  },

  emergencyName: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (trimmed && trimmed.length < 2) return { isValid: false, error: "Emergency contact name must be at least 2 characters." };
    return { isValid: true };
  },

  emergencyPhone: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (trimmed && !INDIAN_PHONE_REGEX.test(trimmed)) {
      return { isValid: false, error: "Emergency contact phone must be a valid 10-digit mobile number." };
    }
    return { isValid: true };
  },

  bloodGroup: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_BLOOD_GROUPS.includes(value as any)) {
      return { isValid: false, error: `Invalid blood group selected. Must be one of: ${ALLOWED_BLOOD_GROUPS.join(", ")}` };
    }
    return { isValid: true };
  },

  nationality: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Nationality is required." };
    return { isValid: true };
  },

  idProofType: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_ID_TYPES.includes(value as any)) {
      return { isValid: false, error: `Invalid ID Proof type selected. Must be one of: ${ALLOWED_ID_TYPES.join(", ")}` };
    }
    return { isValid: true };
  },

  idProofNumber: (type: string, number: string): { isValid: boolean; error?: string } => {
    const trimmed = (number || "").trim().toUpperCase();
    if (!trimmed) return { isValid: false, error: "ID Proof Number is required." };

    switch (type) {
      case "Aadhaar":
        if (!AADHAAR_REGEX.test(trimmed)) return { isValid: false, error: "Aadhaar number must be exactly 12 digits." };
        break;
      case "PAN Card":
        if (!PAN_REGEX.test(trimmed)) return { isValid: false, error: "PAN number format invalid (e.g. ABCDE1234F)." };
        break;
      case "Passport":
        if (!PASSPORT_REGEX.test(trimmed)) return { isValid: false, error: "Passport format invalid (e.g. A1234567)." };
        break;
      case "Voter ID":
        if (!VOTER_ID_REGEX.test(trimmed)) return { isValid: false, error: "Voter ID format invalid (e.g. ABC1234567)." };
        break;
      case "Driving License":
        if (!DRIVING_LICENSE_REGEX.test(trimmed)) return { isValid: false, error: "Driving License format invalid." };
        break;
      default:
        if (trimmed.length < 4) return { isValid: false, error: "ID Proof Number is too short." };
    }
    return { isValid: true };
  },
};

// ==================== MODULE 3: REPORT VALIDATORS ====================
export const validateReportColumn = {
  type: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_REPORT_TYPES.includes(value as any)) {
      return { isValid: false, error: `Report type must be "FIR" or "CSR".` };
    }
    return { isValid: true };
  },

  incidentDate: (value: string): { isValid: boolean; error?: string } => {
    return validatePastOrTodayDate(value);
  },

  incidentTime: (value: string): { isValid: boolean; error?: string } => {
    if (!value || !value.trim()) return { isValid: false, error: "Incident time is required." };
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim())) {
      return { isValid: false, error: "Incident time must be in HH:mm 24-hour format." };
    }
    return { isValid: true };
  },

  location: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Incident location is required." };
    if (trimmed.length < 3) return { isValid: false, error: "Location details must be at least 3 characters." };
    return { isValid: true };
  },

  policeStation: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_POLICE_STATIONS.includes(value as any)) {
      return { isValid: false, error: `Please select a valid Police Station option.` };
    }
    return { isValid: true };
  },

  district: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "District is required." };
    return { isValid: true };
  },

  state: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "State is required." };
    return { isValid: true };
  },

  category: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) {
      return { isValid: false, error: "Please select a valid Category." };
    }
    return { isValid: true };
  },

  offenceType: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Offence type is required." };
    return { isValid: true };
  },

  description: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "Incident description is required." };
    if (trimmed.length < 10) return { isValid: false, error: "Description must be at least 10 characters long." };
    return { isValid: true };
  },

  agreedLegal: (value: boolean): { isValid: boolean; error?: string } => {
    if (!value) return { isValid: false, error: "You must accept the legal declaration statement." };
    return { isValid: true };
  },
};

// ==================== MODULE 4: FIR VALIDATORS ====================
export const validateFirColumn = {
  firNumber: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "FIR Number is required." };
    if (!/^FIR-\d{4}-[A-Z0-9]{4}-\d{4}$/.test(trimmed)) {
      return { isValid: false, error: "Invalid FIR Number format (expected FIR-YYYY-XXXX-XXXX)." };
    }
    return { isValid: true };
  },

  incidentDate: (value: string) => validateReportColumn.incidentDate(value),
  incidentTime: (value: string) => validateReportColumn.incidentTime(value),
  location: (value: string) => validateReportColumn.location(value),
  policeStation: (value: string) => validateReportColumn.policeStation(value),
  category: (value: string) => validateReportColumn.category(value),
  offenceType: (value: string) => validateReportColumn.offenceType(value),
  crimeDescription: (value: string) => validateReportColumn.description(value),

  lossAmount: (value: string): { isValid: boolean; error?: string } => {
    if (!value || !value.trim()) return { isValid: true };
    const num = Number(value.trim());
    if (isNaN(num) || num < 0) return { isValid: false, error: "Loss amount must be a non-negative number." };
    return { isValid: true };
  },

  witnessName: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (trimmed && trimmed.length < 2) return { isValid: false, error: "Witness name must be at least 2 characters." };
    return { isValid: true };
  },

  witnessPhone: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (trimmed && !INDIAN_PHONE_REGEX.test(trimmed)) {
      return { isValid: false, error: "Witness phone must be a valid 10-digit mobile number." };
    }
    return { isValid: true };
  },

  status: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_COMPLAINT_STATUSES.includes(value as any)) {
      return { isValid: false, error: `Invalid status option for FIR.` };
    }
    return { isValid: true };
  },
};

// ==================== MODULE 5: CSR VALIDATORS ====================
export const validateCsrColumn = {
  title: (value: string): { isValid: boolean; error?: string } => {
    const trimmed = (value || "").trim();
    if (!trimmed) return { isValid: false, error: "CSR Title is required." };
    if (trimmed.length < 3) return { isValid: false, error: "CSR Title must be at least 3 characters." };
    return { isValid: true };
  },

  category: (value: string) => validateReportColumn.category(value),
  incidentDate: (value: string) => validateReportColumn.incidentDate(value),
  location: (value: string) => validateReportColumn.location(value),
  policeStation: (value: string) => validateReportColumn.policeStation(value),

  priority: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_PRIORITIES.includes(value as any)) {
      return { isValid: false, error: `Invalid priority level.` };
    }
    return { isValid: true };
  },

  status: (value: string): { isValid: boolean; error?: string } => {
    if (!ALLOWED_COMPLAINT_STATUSES.includes(value as any)) {
      return { isValid: false, error: `Invalid status option for CSR.` };
    }
    return { isValid: true };
  },
};
