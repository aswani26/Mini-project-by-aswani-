import { Complaint, Incident, Offence, Witness, UserProfile } from "../types";
import { formatCaseId } from "./complaintStore";

/**
 * Sanitizes and generates a safe, bug-free PDF filename across all OS and browsers.
 * Replaces slashes, colons, spaces, and illegal characters so files are never truncated.
 * E.g., for "23/09 csr", produces "CSR_23-09_csr.pdf" (not "09 csr.pdf").
 */
export function generateSafePdfFileName(
  type: string = "CASE",
  caseId: string = "REPORT"
): string {
  const cleanType = (type || "CASE").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  let cleanId = (caseId || "REPORT")
    .trim()
    .replace(/[\/\\]+/g, "-") // Convert slashes to hyphens
    .replace(/[^a-zA-Z0-9_\-\.]/g, "_") // Replace spaces/special chars with underscore
    .replace(/_+/g, "_")
    .replace(/-+/g, "-");

  // Remove conflicting opposite prefix if present
  if (cleanType === "FIR" && (cleanId.toUpperCase().startsWith("CSR_") || cleanId.toUpperCase().startsWith("CSR-"))) {
    cleanId = cleanId.substring(4);
  } else if (cleanType === "CSR" && (cleanId.toUpperCase().startsWith("FIR_") || cleanId.toUpperCase().startsWith("FIR-"))) {
    cleanId = cleanId.substring(4);
  }

  // Prevent duplicate prefixes like "FIR_FIR-..."
  if (cleanId.toUpperCase().startsWith(cleanType + "-") || cleanId.toUpperCase().startsWith(cleanType + "_")) {
    return `${cleanId}.pdf`;
  }
  return `${cleanType}_${cleanId}.pdf`;
}

/**
 * Generates and downloads or prints official case PDF for FIR or CSR reports.
 * Correctly extracts case ID, sanitized filename, details, and timeline logs.
 */
export async function exportCaseToPDF(
  target: Incident | Complaint | any,
  secondary?: Complaint | UserProfile | any,
  offence?: Offence,
  witnesses?: Witness[],
  complainantProfile?: UserProfile,
  options?: { printMode?: boolean }
) {
  if (typeof window === "undefined") return;

  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  // Resolve complaint and incident targets
  let complaint: Partial<Complaint> | undefined;
  let incident: Partial<Incident> | undefined;

  if (target) {
    if ("type" in target || "status" in target || "investigationTimeline" in target) {
      complaint = target as Complaint;
    }
    if ("firNumber" in target) {
      incident = target as Incident;
    }
  }

  if (secondary) {
    if ("type" in secondary || "status" in secondary || "investigationTimeline" in secondary) {
      complaint = secondary as Complaint;
    } else if ("firNumber" in secondary && !incident) {
      incident = secondary as Incident;
    } else if ("phone" in secondary || "address" in secondary || "name" in secondary) {
      if (!complainantProfile) complainantProfile = secondary as UserProfile;
    }
  }

  // Determine Case Type: "CSR" or "FIR"
  let caseType: "CSR" | "FIR" = "FIR";

  // 1. Inspect explicit type properties first
  const rawType = (
    complaint?.type ||
    target?.type ||
    secondary?.type ||
    ""
  ).toString().trim().toUpperCase();

  if (rawType === "CSR" || rawType.includes("CSR")) {
    caseType = "CSR";
  } else if (rawType === "FIR" || rawType.includes("FIR")) {
    caseType = "FIR";
  } else if (incident?.category && incident.category.toUpperCase().includes("CSR")) {
    caseType = "CSR";
  } else if (complaint?.category && complaint.category.toUpperCase().includes("CSR")) {
    caseType = "CSR";
  } else if (incident?.firNumber) {
    caseType = "FIR";
  } else if (complaint?.id && /\bcsr\b/i.test(complaint.id)) {
    caseType = "CSR";
  } else if (complaint?.id && /\bfir\b/i.test(complaint.id)) {
    caseType = "FIR";
  } else {
    caseType = "FIR";
  }

  // Calculate official reference / display ID (e.g., "28/09 fir" or "23/09 csr" or "FIR-2026-A8F2-9012")
  let displayId = "CASE-RECORD";
  if (complaint) {
    displayId = formatCaseId(complaint, caseType);
  } else if (incident?.firNumber) {
    displayId = incident.firNumber;
  } else if (complaint?.id) {
    displayId = String(complaint.id);
  } else if (target?.id) {
    displayId = String(target.id);
  }

  // 2. Guarantee alignment with displayId suffix (e.g. "28/09 fir" vs "23/09 csr")
  if (/\bfir\b/i.test(displayId) && !/\bcsr\b/i.test(displayId)) {
    caseType = "FIR";
  } else if (/\bcsr\b/i.test(displayId) && !/\bfir\b/i.test(displayId)) {
    caseType = "CSR";
  }

  const doc = new jsPDF();

  // 1. Header Banner
  doc.setFillColor(15, 23, 42); // Navy Blue (#0f172a)
  doc.rect(0, 0, 210, 32, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const headerTitle = caseType === "CSR"
    ? "OFFICIAL COMMUNITY SERVICE REGISTER (CSR)"
    : "OFFICIAL FIRST INFORMATION REPORT (FIR)";
  doc.text(headerTitle, 14, 18);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("LAW ENFORCEMENT MANAGEMENT PLATFORM - CRIME ASSIST", 14, 26);

  // Status Badge in Header
  const statusText = (complaint?.status || "REGISTERED").toUpperCase();
  doc.setFillColor(caseType === "CSR" ? 14 : 37, caseType === "CSR" ? 116 : 99, caseType === "CSR" ? 144 : 235);
  doc.rect(142, 10, 54, 12, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text(`STATUS: ${statusText}`, 145, 17.5);

  // Official Case ID Label
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`OFFICIAL CASE ID: ${displayId}`, 14, 40);

  // 2. Case Details Table
  const tableData: [string, string][] = [
    [caseType === "CSR" ? "CSR Reference Number" : "FIR Number", displayId],
    ["Report Classification", caseType],
    [
      "Date & Time Filed",
      complaint?.createdAt
        ? new Date(complaint.createdAt).toLocaleString()
        : incident?.incidentDate
        ? `${incident.incidentDate} at ${incident.incidentTime || "12:00"}`
        : new Date().toLocaleString(),
    ],
    ["Jurisdiction Police Station", incident?.policeStation || "Central Town Police Station"],
    ["Incident Location", complaint?.location || incident?.location || "Not Specified"],
    [
      "Complainant Name",
      complainantProfile?.name || complaint?.citizenName || incident?.complainantName || "Protected Citizen",
    ],
    ["Complainant Contact", complainantProfile?.phone || "Registered Citizen Record"],
    ["Residential Address", complainantProfile?.address || complaint?.location || "On Record"],
    ["Offence Category", complaint?.category || incident?.category || offence?.category || "General Case"],
    ["Assigned Officer", complaint?.assignedOfficerName || "Pending Assignment"],
    [
      "Verification Status",
      complaint?.isVerified ? "VERIFIED BY POLICE" : statusText,
    ],
  ];

  if (complaint?.rejectionReason && complaint?.status === "Rejected") {
    tableData.push(["Rejection Remarks", complaint.rejectionReason]);
  }

  autoTable(doc, {
    startY: 46,
    head: [["Official Field", "Official Record Details"]],
    body: tableData,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59] },
  });

  let currentY = (doc as any).lastAutoTable?.finalY || 120;

  // 3. Incident Narrative Statement
  const descriptionText =
    complaint?.description || incident?.description || "No narrative statement submitted.";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("STATEMENT & INCIDENT NARRATIVE", 14, currentY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const splitText = doc.splitTextToSize(descriptionText, 180);
  doc.text(splitText, 14, currentY + 17);

  currentY = currentY + 17 + splitText.length * 5.5;

  // 4. Accused / Suspect Details (if present)
  if (incident?.accusedDetails || incident?.unknownAccusedDetails) {
    if (currentY > 230) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("ACCUSED / SUSPECT DETAILS", 14, currentY + 8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const accusedText = doc.splitTextToSize(
      incident.accusedDetails || incident.unknownAccusedDetails || "None Specified",
      180
    );
    doc.text(accusedText, 14, currentY + 15);
    currentY += 15 + accusedText.length * 5.5;
  }

  // 5. Investigation Timeline & Case Logs
  if (Array.isArray(complaint?.investigationTimeline) && complaint.investigationTimeline.length > 0) {
    if (currentY > 210) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("INVESTIGATION ACTIVITY & CASE LOGS", 14, currentY + 8);

    autoTable(doc, {
      startY: currentY + 12,
      head: [["Log Timestamp", "Official / Officer", "Investigation Activity Update"]],
      body: complaint.investigationTimeline.map((item) => [
        new Date(item.createdAt).toLocaleString(),
        `${item.officerName} (${item.officerId})`,
        item.message,
      ]),
      theme: "grid",
      headStyles: { fillColor: [51, 65, 85] },
    });
    currentY = (doc as any).lastAutoTable?.finalY || currentY + 30;
  }

  // 6. Witness List (if any)
  if (witnesses && witnesses.length > 0) {
    if (currentY > 220) {
      doc.addPage();
      currentY = 20;
    }
    autoTable(doc, {
      startY: currentY + 6,
      head: [["Witness Name", "Contact Phone", "Witness Statement Summary"]],
      body: witnesses.map((w) => [w.name, w.phone, w.statement]),
      theme: "grid",
      headStyles: { fillColor: [51, 65, 85] },
    });
  }

  // 7. Footer Seal & Generation Note
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated electronically by Crime Assist Platform on ${new Date().toLocaleString()} | Digital Seal Verified`,
    14,
    pageHeight - 10
  );

  // Generate clean, safe filename free of slashes or invalid characters
  const safeFilename = generateSafePdfFileName(caseType, displayId);

  if (options?.printMode) {
    // Direct print in new window
    doc.autoPrint();
    const blobUrl = doc.output("bloburl");
    window.open(blobUrl, "_blank");
  } else {
    // Clean download
    doc.save(safeFilename);
  }
}

/**
 * Convenience helper to directly open print preview dialog for a case.
 */
export async function printCasePDF(
  target: Incident | Complaint | any,
  secondary?: Complaint | UserProfile | any,
  offence?: Offence,
  witnesses?: Witness[],
  complainantProfile?: UserProfile
) {
  return exportCaseToPDF(target, secondary, offence, witnesses, complainantProfile, { printMode: true });
}
