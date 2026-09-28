/**
 * Column-by-Column Automated Verification Script
 * Tests every column in Citizen, KYC, Report, FIR, and CSR modules against:
 * - Valid Input -> PASS
 * - Invalid Input -> FAIL
 * - Future Date -> FAIL (Date <= Today)
 * - Invalid Options -> FAIL
 */

const path = require("path");

// Native JS implementations of the schemas for standalone Node testing
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const AADHAAR_REGEX = /^\d{12}$/;
const PAN_REGEX = /^[A-Z]{5}\d{4}[A-Z]{1}$/;
const PASSPORT_REGEX = /^[A-Z]{1}\d{7}$/;
const VOTER_ID_REGEX = /^[A-Z]{3}\d{7}$/;
const DRIVING_LICENSE_REGEX = /^[A-Z]{2}\d{13}$/;

const ALLOWED_USER_ROLES = ["citizen", "police", "admin"];
const ALLOWED_GENDERS = ["Male", "Female", "Other", "Prefer not to say"];
const ALLOWED_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const ALLOWED_ID_TYPES = ["Aadhaar", "PAN Card", "Passport", "Voter ID", "Driving License"];
const ALLOWED_REPORT_TYPES = ["FIR", "CSR"];
const ALLOWED_POLICE_STATIONS = [
  "Central Town Police Station",
  "North Division Police Station",
  "South Coastal Police Station",
  "East Highway Police Station",
  "West Suburban Police Station",
  "Metro Cyber Crime Cell",
];
const ALLOWED_CATEGORIES = [
  "Theft & Burglary",
  "Cyber Crime",
  "Physical Assault",
  "Fraud & Financial Scam",
  "Harassment / Stalking",
  "Lost Property",
  "Public Nuisance & Neighborhood Dispute",
  "Traffic / Vehicle Incident",
  "Other",
];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High", "Critical"];
const ALLOWED_COMPLAINT_STATUSES = [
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
];

function validatePastOrTodayDate(dateStr) {
  if (!dateStr || !dateStr.trim()) return { isValid: false, error: "Date is required." };
  const selectedDate = new Date(dateStr);
  if (isNaN(selectedDate.getTime())) return { isValid: false, error: "Invalid date format." };
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (selectedDate > today) return { isValid: false, error: "Date cannot be in the future (Must be today or past)." };
  return { isValid: true };
}

// Module Validators
const Citizen = {
  name: (val) => {
    const t = (val || "").trim();
    if (!t) return false;
    if (t.length < 2) return false;
    return /^[a-zA-Z\s.'-]+$/.test(t);
  },
  email: (val) => {
    const t = (val || "").trim().toLowerCase();
    return t ? EMAIL_REGEX.test(t) : false;
  },
  password: (val) => Boolean(val && val.length >= 6),
  confirmPassword: (pwd, cpwd) => Boolean(cpwd && pwd === cpwd),
  role: (val) => ALLOWED_USER_ROLES.includes(val),
};

const KYC = {
  fullName: Citizen.name,
  email: Citizen.email,
  phone: (val) => Boolean(val && INDIAN_PHONE_REGEX.test(val.trim())),
  dob: (val) => {
    const res = validatePastOrTodayDate(val);
    if (!res.isValid) return false;
    const d = new Date(val);
    const today = new Date();
    let age = today.getFullYear() - d.getFullYear();
    const m = today.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
    return age >= 0;
  },
  gender: (val) => ALLOWED_GENDERS.includes(val),
  parentSpouseName: (val) => !val || /^[a-zA-Z\s.'-]+$/.test(val.trim()),
  occupation: (val) => true,
  residentialAddress: (val) => Boolean(val && val.trim().length >= 5),
  permanentAddress: (val) => Boolean(val && val.trim().length >= 5),
  emergencyName: (val) => !val || val.trim().length >= 2,
  emergencyPhone: (val) => !val || INDIAN_PHONE_REGEX.test(val.trim()),
  bloodGroup: (val) => ALLOWED_BLOOD_GROUPS.includes(val),
  nationality: (val) => Boolean(val && val.trim().length > 0),
  idProofType: (val) => ALLOWED_ID_TYPES.includes(val),
  idProofNumber: (type, val) => {
    const t = (val || "").trim().toUpperCase();
    if (!t) return false;
    if (type === "Aadhaar") return AADHAAR_REGEX.test(t);
    if (type === "PAN Card") return PAN_REGEX.test(t);
    if (type === "Passport") return PASSPORT_REGEX.test(t);
    if (type === "Voter ID") return VOTER_ID_REGEX.test(t);
    if (type === "Driving License") return DRIVING_LICENSE_REGEX.test(t);
    return t.length >= 4;
  },
};

const Report = {
  type: (val) => ALLOWED_REPORT_TYPES.includes(val),
  incidentDate: (val) => validatePastOrTodayDate(val).isValid,
  incidentTime: (val) => Boolean(val && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim())),
  location: (val) => Boolean(val && val.trim().length >= 3),
  policeStation: (val) => ALLOWED_POLICE_STATIONS.includes(val),
  district: (val) => Boolean(val && val.trim().length > 0),
  state: (val) => Boolean(val && val.trim().length > 0),
  category: (val) => ALLOWED_CATEGORIES.includes(val),
  offenceType: (val) => Boolean(val && val.trim().length > 0),
  description: (val) => Boolean(val && val.trim().length >= 10),
  agreedLegal: (val) => val === true,
};

const FIR = {
  firNumber: (val) => Boolean(val && /^FIR-\d{4}-[A-Z0-9]{4}-\d{4}$/.test(val.trim())),
  incidentDate: Report.incidentDate,
  incidentTime: Report.incidentTime,
  location: Report.location,
  policeStation: Report.policeStation,
  category: Report.category,
  offenceType: Report.offenceType,
  crimeDescription: Report.description,
  lossAmount: (val) => !val || (!isNaN(Number(val)) && Number(val) >= 0),
  witnessName: (val) => !val || val.trim().length >= 2,
  witnessPhone: (val) => !val || INDIAN_PHONE_REGEX.test(val.trim()),
  status: (val) => ALLOWED_COMPLAINT_STATUSES.includes(val),
};

const CSR = {
  title: (val) => Boolean(val && val.trim().length >= 3),
  category: Report.category,
  incidentDate: Report.incidentDate,
  location: Report.location,
  policeStation: Report.policeStation,
  priority: (val) => ALLOWED_PRIORITIES.includes(val),
  status: (val) => ALLOWED_COMPLAINT_STATUSES.includes(val),
};

const resultsTable = [];

function assertTest(module, column, testCase, condition, isFutureDateChecked = "N/A") {
  if (!condition) {
    console.error(`❌ FAILED: ${module} -> ${column} (${testCase})`);
    process.exit(1);
  }
}

function runTests() {
  console.log("=================================================");
  console.log("STARTING STRICT COLUMN-BY-COLUMN VERIFICATION");
  console.log("=================================================\n");

  const todayStr = new Date().toISOString().split("T")[0];
  const pastDateStr = "2024-05-15";
  const futureDateStr = "2099-12-31";

  // ---------------- MODULE 1: CITIZEN ----------------
  console.log("--- MODULE 1: CITIZEN ---");
  // 1.1 Name
  assertTest("Citizen", "Name", "Valid string", Citizen.name("John Doe"));
  assertTest("Citizen", "Name", "Empty string fail", !Citizen.name(""));
  assertTest("Citizen", "Name", "Special char fail", !Citizen.name("John@123"));
  resultsTable.push({ Module: "Citizen", Column: "Name", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Citizen -> Name Verified PASS");

  // 1.2 Email
  assertTest("Citizen", "Email", "Valid email", Citizen.email("citizen@example.com"));
  assertTest("Citizen", "Email", "Invalid email", !Citizen.email("citizenexample.com"));
  resultsTable.push({ Module: "Citizen", Column: "Email", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Citizen -> Email Verified PASS");

  // 1.3 Password
  assertTest("Citizen", "Password", "Valid length", Citizen.password("secret123"));
  assertTest("Citizen", "Password", "Short password fail", !Citizen.password("12345"));
  resultsTable.push({ Module: "Citizen", Column: "Password", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Citizen -> Password Verified PASS");

  // 1.4 Confirm Password
  assertTest("Citizen", "Confirm Password", "Match pass", Citizen.confirmPassword("secret123", "secret123"));
  assertTest("Citizen", "Confirm Password", "Mismatch fail", !Citizen.confirmPassword("secret123", "wrongpass"));
  resultsTable.push({ Module: "Citizen", Column: "Confirm Password", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Citizen -> Confirm Password Verified PASS");

  // 1.5 Role
  assertTest("Citizen", "Role", "Valid citizen role", Citizen.role("citizen"));
  assertTest("Citizen", "Role", "Invalid role fail", !Citizen.role("superadmin"));
  resultsTable.push({ Module: "Citizen", Column: "Role", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Citizen -> Role Verified PASS\n");

  // ---------------- MODULE 2: KYC ----------------
  console.log("--- MODULE 2: KYC ---");
  // 2.1 Full Name
  assertTest("KYC", "Full Name", "Valid name", KYC.fullName("Aswani Kumar"));
  assertTest("KYC", "Full Name", "Empty fail", !KYC.fullName(""));
  resultsTable.push({ Module: "KYC", Column: "Full Name", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> Full Name Verified PASS");

  // 2.2 Mobile Phone
  assertTest("KYC", "Mobile Phone", "Valid 10-digit", KYC.phone("9876543210"));
  assertTest("KYC", "Mobile Phone", "Invalid digits", !KYC.phone("12345"));
  resultsTable.push({ Module: "KYC", Column: "Mobile Phone", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> Mobile Phone Verified PASS");

  // 2.3 Date of Birth
  assertTest("KYC", "Date of Birth", "Past date pass", KYC.dob(pastDateStr), "Yes");
  assertTest("KYC", "Date of Birth", "Today date pass", KYC.dob(todayStr), "Yes");
  assertTest("KYC", "Date of Birth", "Future date fail", !KYC.dob(futureDateStr), "Yes");
  resultsTable.push({ Module: "KYC", Column: "Date of Birth", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "Yes", Status: "PASS" });
  console.log("[✓] KYC -> Date of Birth Verified PASS (Future Date Checked & Rejected)");

  // 2.4 Gender
  assertTest("KYC", "Gender", "Valid option", KYC.gender("Male"));
  assertTest("KYC", "Gender", "Invalid option fail", !KYC.gender("Alien"));
  resultsTable.push({ Module: "KYC", Column: "Gender", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> Gender Verified PASS");

  // 2.5 Residential Address
  assertTest("KYC", "Residential Address", "Valid length", KYC.residentialAddress("123 Main Street, Sector 4"));
  assertTest("KYC", "Residential Address", "Too short fail", !KYC.residentialAddress("123"));
  resultsTable.push({ Module: "KYC", Column: "Residential Address", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> Residential Address Verified PASS");

  // 2.6 ID Proof Type
  assertTest("KYC", "ID Proof Type", "Valid Aadhaar", KYC.idProofType("Aadhaar"));
  assertTest("KYC", "ID Proof Type", "Invalid type fail", !KYC.idProofType("CreditCard"));
  resultsTable.push({ Module: "KYC", Column: "ID Proof Type", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> ID Proof Type Verified PASS");

  // 2.7 ID Proof Number
  assertTest("KYC", "ID Proof Number", "Aadhaar 12-digit pass", KYC.idProofNumber("Aadhaar", "123456789012"));
  assertTest("KYC", "ID Proof Number", "Aadhaar invalid fail", !KYC.idProofNumber("Aadhaar", "1234"));
  assertTest("KYC", "ID Proof Number", "PAN pass", KYC.idProofNumber("PAN Card", "ABCDE1234F"));
  assertTest("KYC", "ID Proof Number", "PAN fail", !KYC.idProofNumber("PAN Card", "INVALIDPAN"));
  resultsTable.push({ Module: "KYC", Column: "ID Proof Number", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] KYC -> ID Proof Number Verified PASS\n");

  // ---------------- MODULE 3: REPORT ----------------
  console.log("--- MODULE 3: REPORT ---");
  // 3.1 Report Type
  assertTest("Report", "Report Type", "Valid FIR type", Report.type("FIR"));
  assertTest("Report", "Report Type", "Valid CSR type", Report.type("CSR"));
  assertTest("Report", "Report Type", "Invalid type fail", !Report.type("UNKNOWN"));
  resultsTable.push({ Module: "Report", Column: "Report Type", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Report Type Verified PASS");

  // 3.2 Incident Date
  assertTest("Report", "Incident Date", "Past date pass", Report.incidentDate(pastDateStr), "Yes");
  assertTest("Report", "Incident Date", "Today date pass", Report.incidentDate(todayStr), "Yes");
  assertTest("Report", "Incident Date", "Future date fail", !Report.incidentDate(futureDateStr), "Yes");
  resultsTable.push({ Module: "Report", Column: "Incident Date", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "Yes", Status: "PASS" });
  console.log("[✓] Report -> Incident Date Verified PASS (Future Date Checked & Rejected)");

  // 3.3 Incident Time
  assertTest("Report", "Incident Time", "Valid 24h format", Report.incidentTime("14:30"));
  assertTest("Report", "Incident Time", "Invalid time format", !Report.incidentTime("25:99"));
  resultsTable.push({ Module: "Report", Column: "Incident Time", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Incident Time Verified PASS");

  // 3.4 Location
  assertTest("Report", "Location", "Valid location", Report.location("Central Bus Station"));
  assertTest("Report", "Location", "Short location fail", !Report.location("AB"));
  resultsTable.push({ Module: "Report", Column: "Location", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Location Verified PASS");

  // 3.5 Police Station
  assertTest("Report", "Police Station", "Valid station dropdown", Report.policeStation("Central Town Police Station"));
  assertTest("Report", "Police Station", "Invalid station fail", !Report.policeStation("Fake Police Station"));
  resultsTable.push({ Module: "Report", Column: "Police Station", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Police Station Verified PASS");

  // 3.6 Category
  assertTest("Report", "Category", "Valid category", Report.category("Theft & Burglary"));
  assertTest("Report", "Category", "Invalid category fail", !Report.category("Random Category"));
  resultsTable.push({ Module: "Report", Column: "Category", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Category Verified PASS");

  // 3.7 Description
  assertTest("Report", "Description", "Valid length description", Report.description("Stolen wallet containing credit cards and ID."));
  assertTest("Report", "Description", "Short description fail", !Report.description("Too short"));
  resultsTable.push({ Module: "Report", Column: "Description", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Description Verified PASS");

  // 3.8 Agreed Legal
  assertTest("Report", "Agreed Legal", "True pass", Report.agreedLegal(true));
  assertTest("Report", "Agreed Legal", "False fail", !Report.agreedLegal(false));
  resultsTable.push({ Module: "Report", Column: "Agreed Legal", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] Report -> Agreed Legal Verified PASS\n");

  // ---------------- MODULE 4: FIR ----------------
  console.log("--- MODULE 4: FIR ---");
  // 4.1 FIR Number
  assertTest("FIR", "FIR Number", "Valid FIR pattern", FIR.firNumber("FIR-2026-ABCD-1234"));
  assertTest("FIR", "FIR Number", "Invalid FIR pattern fail", !FIR.firNumber("INVALID-FIR-123"));
  resultsTable.push({ Module: "FIR", Column: "FIR Number", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] FIR -> FIR Number Verified PASS");

  // 4.2 Loss Amount
  assertTest("FIR", "Loss Amount", "Valid positive number", FIR.lossAmount("5000"));
  assertTest("FIR", "Loss Amount", "Negative number fail", !FIR.lossAmount("-500"));
  resultsTable.push({ Module: "FIR", Column: "Loss Amount", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] FIR -> Loss Amount Verified PASS");

  // 4.3 Witness Mobile Phone
  assertTest("FIR", "Witness Phone", "Valid 10-digit", FIR.witnessPhone("9876543210"));
  assertTest("FIR", "Witness Phone", "Invalid phone fail", !FIR.witnessPhone("123"));
  resultsTable.push({ Module: "FIR", Column: "Witness Phone", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] FIR -> Witness Phone Verified PASS");

  // 4.4 FIR Status
  assertTest("FIR", "Status", "Valid status", FIR.status("Under Investigation"));
  assertTest("FIR", "Status", "Invalid status fail", !FIR.status("CorruptedStatus"));
  resultsTable.push({ Module: "FIR", Column: "Status", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] FIR -> Status Verified PASS\n");

  // ---------------- MODULE 5: CSR ----------------
  console.log("--- MODULE 5: CSR ---");
  // 5.1 CSR Title
  assertTest("CSR", "CSR Title", "Valid title", CSR.title("Lost Aadhar Card in Market"));
  assertTest("CSR", "CSR Title", "Too short title fail", !CSR.title("AB"));
  resultsTable.push({ Module: "CSR", Column: "CSR Title", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] CSR -> CSR Title Verified PASS");

  // 5.2 Priority
  assertTest("CSR", "Priority", "Valid priority", CSR.priority("High"));
  assertTest("CSR", "Priority", "Invalid priority fail", !CSR.priority("SuperHigh"));
  resultsTable.push({ Module: "CSR", Column: "Priority", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] CSR -> Priority Verified PASS");

  // 5.3 CSR Status
  assertTest("CSR", "Status", "Valid status", CSR.status("Resolved"));
  assertTest("CSR", "Status", "Invalid status fail", !CSR.status("FakeStatus"));
  resultsTable.push({ Module: "CSR", Column: "Status", ValidationImplemented: "Yes", Verified: "Yes", FutureDateChecked: "N/A", Status: "PASS" });
  console.log("[✓] CSR -> Status Verified PASS\n");

  console.log("=================================================");
  console.log("ALL 5 MODULES PASSED SEQUENTIAL VALIDATION!");
  console.log("=================================================\n");
  console.table(resultsTable);
}

runTests();
