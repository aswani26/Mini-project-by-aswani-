"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  FileText,
  UserCheck,
  MapPin,
  AlertTriangle,
  Upload,
  Users,
  CheckCircle2,
  Copy,
  ArrowRight,
  Plus,
  Trash2,
  Loader2,
  Lock,
  User,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { initialComplaints, initialIncidents } from "@/lib/mockStore";
import { Complaint, Incident } from "@/types";
import { addGlobalComplaint, generateCaseId } from "@/lib/complaintStore";
import { validateReportColumn, validateFirColumn, validateCsrColumn } from "@/lib/validationSchemas";

function generateFIRNumber(): string {
  const year = new Date().getFullYear();
  const part1 = Math.random().toString(36).substring(2, 6).toUpperCase();
  const part2 = Math.floor(1000 + Math.random() * 9000);
  return `FIR-${year}-${part1}-${part2}`;
}

export default function ReportIncidentPage() {
  return (
    <ProtectedRoute allowedRoles={["citizen", "police", "admin"]}>
      <ReportIncidentContent />
    </ProtectedRoute>
  );
}

function ReportIncidentContent() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [reportType, setReportType] = useState<"FIR" | "CSR">("FIR");
  const [currentStep, setCurrentStep] = useState(1);

  // Check if citizen KYC profile is complete
  const isKycComplete = Boolean(
    profile?.isKycCompleted ||
    (profile?.name?.trim() &&
      profile?.email?.trim() &&
      profile?.phone?.trim() &&
      profile?.address?.trim() &&
      profile?.dob?.trim() &&
      profile?.idProofNumber?.trim())
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = params.get("type");
      if (t === "CSR" || t === "FIR") {
        setReportType(t);
      }
    }
  }, []);

  const currentUser = {
    name: profile?.name || user?.displayName || "Verified Citizen",
    email: profile?.email || user?.email || "Email on File",
    phone: profile?.phone || "Phone on File",
    address: profile?.address || "Registered Address",
  };

  // Form State
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [incidentTime, setIncidentTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  const [location, setLocation] = useState("");
  const [policeStation, setPoliceStation] = useState("Central Town Police Station");
  const [district, setDistrict] = useState("Central");
  const [state, setState] = useState("Kerala");
  const [description, setDescription] = useState("");
  const [accusedDetails, setAccusedDetails] = useState("");
  const [unknownAccusedDetails, setUnknownAccusedDetails] = useState("");

  // Step 3: Offence
  const [category, setCategory] = useState("Theft & Burglary");
  const [offenceType, setOffenceType] = useState("Snatching / Theft");
  const [lossAmount, setLossAmount] = useState("");
  const [injuryDetails, setInjuryDetails] = useState("");
  const [threatDetails, setThreatDetails] = useState("");

  // Step 4: Evidence & Witnesses
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [witnesses, setWitnesses] = useState<Array<{ name: string; phone: string; address: string; statement: string }>>([
    { name: "", phone: "", address: "", statement: "" },
  ]);

  // Step 5: Statement
  const [declaration, setDeclaration] = useState(
    "I hereby declare that the information provided above is true and accurate to the best of my knowledge."
  );
  const [agreedLegal, setAgreedLegal] = useState(false);

  // Submitted FIR Result
  const [generatedFIRNumber, setGeneratedFIRNumber] = useState<string | null>(null);

  const addWitnessRow = () => {
    setWitnesses([...witnesses, { name: "", phone: "", address: "", statement: "" }]);
  };

  const removeWitnessRow = (index: number) => {
    setWitnesses(witnesses.filter((_, i) => i !== index));
  };

  const handleWitnessChange = (index: number, field: string, value: string) => {
    const updated = [...witnesses];
    (updated[index] as any)[field] = value;
    setWitnesses(updated);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isKycComplete) {
      toast.error("Please complete and update your KYC Profile Settings before registering a complaint.");
      router.push("/citizen");
      return;
    }
    // 1. Module 3: Report Column Validations
    const typeVal = validateReportColumn.type(reportType);
    if (!typeVal.isValid) { toast.error(typeVal.error!); return; }

    const dateVal = validateReportColumn.incidentDate(incidentDate);
    if (!dateVal.isValid) { toast.error(dateVal.error!); return; }

    const timeVal = validateReportColumn.incidentTime(incidentTime);
    if (!timeVal.isValid) { toast.error(timeVal.error!); return; }

    const locVal = validateReportColumn.location(location);
    if (!locVal.isValid) { toast.error(locVal.error!); return; }

    const catVal = validateReportColumn.category(category);
    if (!catVal.isValid) { toast.error(catVal.error!); return; }

    const descVal = validateReportColumn.description(description);
    if (!descVal.isValid) { toast.error(descVal.error!); return; }

    const legVal = validateReportColumn.agreedLegal(agreedLegal);
    if (!legVal.isValid) { toast.error(legVal.error!); return; }

    // 2. Module 4 & 5 (FIR & CSR) Specific Column Validations
    if (reportType === "FIR") {
      const psVal = validateReportColumn.policeStation(policeStation);
      if (!psVal.isValid) { toast.error(psVal.error!); return; }

      const distVal = validateReportColumn.district(district);
      if (!distVal.isValid) { toast.error(distVal.error!); return; }

      const stVal = validateReportColumn.state(state);
      if (!stVal.isValid) { toast.error(stVal.error!); return; }

      const offVal = validateReportColumn.offenceType(offenceType);
      if (!offVal.isValid) { toast.error(offVal.error!); return; }

      const lossVal = validateFirColumn.lossAmount(lossAmount);
      if (!lossVal.isValid) { toast.error(lossVal.error!); return; }

      for (let i = 0; i < witnesses.length; i++) {
        const w = witnesses[i];
        if (w.name || w.phone || w.statement) {
          const wNameVal = validateFirColumn.witnessName(w.name);
          if (!wNameVal.isValid) { toast.error(`Witness #${i + 1}: ${wNameVal.error}`); return; }
          const wPhoneVal = validateFirColumn.witnessPhone(w.phone);
          if (!wPhoneVal.isValid) { toast.error(`Witness #${i + 1}: ${wPhoneVal.error}`); return; }
        }
      }
    } else if (reportType === "CSR") {
      const csrTitleVal = validateCsrColumn.title(`${category} - ${location || "General"}`);
      if (!csrTitleVal.isValid) { toast.error(csrTitleVal.error!); return; }
    }

    const firNo = generateFIRNumber();
    const complaintId = generateCaseId(reportType);
    setIsSubmitting(true);

    try {
      let uploadedEvidence: any[] = [];

      // 3. Upload Evidence files to Local Disk backend if files selected
      if (selectedFiles.length > 0) {
        try {
          const uploadData = new FormData();
          uploadData.append("complaintId", complaintId);
          uploadData.append("citizenName", currentUser.name);
          selectedFiles.forEach((file) => {
            uploadData.append("files", file);
          });

          // Bounded fetch with generous 60s timeout for local file uploads
          const controller = new AbortController();
          const timer = setTimeout(() => {
            try {
              controller.abort(new Error("Evidence upload timeout after 60s"));
            } catch {
              controller.abort();
            }
          }, 60000);

          try {
            const uploadRes = await fetch("/api/evidence/upload", {
              method: "POST",
              body: uploadData,
              signal: controller.signal,
            });

            let result: any = null;
            try {
              const text = await uploadRes.text();
              result = JSON.parse(text);
            } catch (e) {}

            if (uploadRes.ok && result?.success && Array.isArray(result.evidence)) {
              uploadedEvidence = result.evidence;
              toast.success(`${uploadedEvidence.length} media file(s) saved to project local storage successfully.`);
            } else {
              console.warn("Evidence upload notice:", result?.message || uploadRes.status);
              // Resilient fallback: preserve media in local session so complaint is never blocked
              uploadedEvidence = selectedFiles.map((file, idx) => ({
                id: `ev_local_${Date.now()}_${idx}`,
                fileName: file.name,
                fileType: file.type || "application/octet-stream",
                filePath: URL.createObjectURL(file),
                fileSize: file.size,
                uploadedAt: new Date().toISOString(),
              }));
              toast.info("Media attached in local session mode.");
            }
          } finally {
            clearTimeout(timer);
          }
        } catch (err: any) {
          if (
            err?.name === "AbortError" ||
            String(err?.message || "").toLowerCase().includes("aborted") ||
            String(err?.message || "").toLowerCase().includes("signal is aborted")
          ) {
            console.warn("Evidence upload cancelled/timed out, active fallback mode engaged.");
          } else {
            console.warn("Evidence upload fallback active:", err?.message);
          }
          // Fallback so the citizen is NEVER blocked from completing their report
          uploadedEvidence = selectedFiles.map((file, idx) => ({
            id: `ev_local_${Date.now()}_${idx}`,
            fileName: file.name,
            fileType: file.type || "application/octet-stream",
            filePath: URL.createObjectURL(file),
            fileSize: file.size,
            uploadedAt: new Date().toISOString(),
          }));
        }
      }

      // 4. Register Complaint into live application workflow (CSR and FIR)
      const newComplaint: Complaint = {
        id: complaintId,
        citizenId: user?.uid || "citizen_demo_uid",
        citizenName: currentUser.name,
        type: reportType,
        title: `${category} - ${location || policeStation}`,
        description: description,
        location: location || policeStation,
        status: "Pending",
        priority: "Medium",
        category: category,
        evidenceFiles: uploadedEvidence,
        imageUrl: uploadedEvidence.length > 0 ? (
          uploadedEvidence[0].filePath.startsWith("blob:")
            ? uploadedEvidence[0].filePath
            : `/api/evidence/file?filePath=${encodeURIComponent(uploadedEvidence[0].filePath)}`
        ) : null,
        assignedOfficerId: null,
        assignedOfficerName: null,
        isVerified: false,
        isBroadcasted: false,
        createdAt: new Date().toISOString(),
      };

      const newIncident: Incident = {
        id: `inc_${Date.now()}`,
        firNumber: firNo,
        complainantId: user?.uid || "citizen_demo_uid",
        complainantName: currentUser.name,
        incidentDate: incidentDate,
        incidentTime: incidentTime,
        location: location || policeStation,
        policeStation: policeStation,
        district: district,
        state: state,
        description: description,
        accusedDetails: accusedDetails,
        unknownAccusedDetails: unknownAccusedDetails,
        category: category,
        createdAt: new Date().toISOString(),
      };

      addGlobalComplaint(newComplaint);
      initialIncidents.unshift(newIncident);

      setGeneratedFIRNumber(firNo);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      toast.success(`Official ${reportType} Registered: ${firNo}`);
    } catch (submitErr: any) {
      console.error("Complaint registration error:", submitErr);
      toast.error(submitErr?.message || "Failed to submit report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyFIR = () => {
    if (generatedFIRNumber) {
      navigator.clipboard.writeText(generatedFIRNumber);
      toast.success("FIR Number copied to clipboard!");
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Loading Report Incident Portal...</p>
        </div>
      </div>
    );
  }

  // If citizen KYC is incomplete, block form access and display clear message with button to KYC Profile Settings
  if (!isKycComplete) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
        <Navbar />

        <main className="flex-1 max-w-2xl mx-auto px-4 py-16 space-y-6 w-full flex flex-col items-center justify-center text-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 border-2 border-amber-500/50 shadow-2xl space-y-6 w-full animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>KYC Verification Required</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                KYC Profile Incomplete
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
                Please complete and update your KYC Profile Settings before registering a complaint.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 text-left space-y-2">
              <div className="font-bold flex items-center space-x-1.5">
                <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Mandatory KYC Requirements:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <li>Full Name & Contact Mobile Number</li>
                <li>Valid Residential Street Address</li>
                <li>Date of Birth & Gender</li>
                <li>Government ID Proof Type & Number (Aadhaar, Passport, Voter ID)</li>
              </ul>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/citizen"
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-red-500/25 flex items-center justify-center space-x-2 transition-all cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>Go to KYC Profile Settings</span>
              </Link>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-8 space-y-8 w-full">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-red-100 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold">
            <Shield className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>INCIDENT REGISTRATION WIZARD</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            File Official Police Complaint
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Comprehensive digital reporting portal for citizens
          </p>
        </div>

        {/* Report Type Switcher */}
        {!generatedFIRNumber && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-1.5 border border-slate-200 dark:border-slate-800 flex justify-center gap-2 shadow-sm">
            <button
              onClick={() => { setReportType("FIR"); setCurrentStep(1); }}
              className={`flex-1 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 ${
                reportType === "FIR"
                  ? "bg-red-600 text-white shadow-md shadow-red-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>FIR (First Information Report)</span>
            </button>
            <button
              onClick={() => { setReportType("CSR"); setCurrentStep(1); }}
              className={`flex-1 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 ${
                reportType === "CSR"
                  ? "bg-rose-600 text-white shadow-md shadow-rose-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>CSR (Community Service Register)</span>
            </button>
          </div>
        )}

        {/* Submission Completed Result Screen */}
        {generatedFIRNumber ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-emerald-500/50 text-center space-y-6 shadow-xl animate-in zoom-in-95">
            <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto animate-bounce" />
            
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                OFFICIAL REGISTRATION SUCCESSFUL
              </span>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white">Incident File Created</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your report has been submitted to {policeStation} and assigned for review.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md mx-auto space-y-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Official Reference Number</span>
              <div className="flex items-center justify-center space-x-3">
                <span className="text-2xl font-mono font-extrabold text-red-600 dark:text-red-400">{generatedFIRNumber}</span>
                <button
                  onClick={handleCopyFIR}
                  className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  title="Copy Reference Number"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-4 pt-4">
              <Link
                href="/citizen"
                className="px-6 py-3 rounded-xl bg-red-600 text-white text-xs font-bold shadow-lg shadow-red-500/25"
              >
                Return to Citizen Dashboard
              </Link>
            </div>
          </div>
        ) : reportType === "CSR" ? (
          /* DEDICATED CSR FORM (EXACTLY 5 OPTIONS) */
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
            <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
              <FileText className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <span>CSR (Community Service Register) — Quick Incident Form</span>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-6">
              {/* OPTION 1: Incident Category / Subject */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  1. Incident Category / Subject *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 font-medium"
                >
                  <option value="Lost Article / Misplaced Property">Lost Article / Misplaced Property</option>
                  <option value="Misplaced ID / Passport / Driver License">Misplaced ID / Passport / Driver License</option>
                  <option value="Public Nuisance & Neighborhood Noise">Public Nuisance & Neighborhood Noise</option>
                  <option value="Minor Financial Dispute / Advance Money">Minor Financial Dispute / Advance Money</option>
                  <option value="General CSR Petition & Information">General CSR Petition & Information</option>
                </select>
              </div>

              {/* OPTION 2: Incident Date & Time */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  2. Incident Date &amp; Time *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="date"
                    required
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                  />
                  <input
                    type="time"
                    required
                    value={incidentTime}
                    onChange={(e) => setIncidentTime(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              {/* OPTION 3: Exact Location / Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  3. Exact Incident Location / Address *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bus Stand Terminal / Civil Station Ward 4"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* OPTION 4: Brief Incident Narrative */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  4. Brief Incident Description / Narrative *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide brief narrative regarding lost article or incident..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* OPTION 5: Add Media / Upload Image */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                    <Upload className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>5. Add Media / Upload Image (Optional)</span>
                  </label>
                  <span className="text-[10px] text-slate-500 font-medium">JPG, PNG, MP4, PDF</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf"
                    className="hidden"
                    id="csr-media-upload-5"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const newFiles = Array.from(e.target.files);
                        setSelectedFiles((prev) => [...prev, ...newFiles]);
                      }
                    }}
                  />
                  <label
                    htmlFor="csr-media-upload-5"
                    className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md flex items-center justify-center space-x-2 transition-all shrink-0"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Browse Media Files</span>
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {selectedFiles.length > 0 ? `${selectedFiles.length} file(s) attached` : "No image selected"}
                  </span>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {selectedFiles.map((f, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2 truncate">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                            {f.type.startsWith("video/") ? "Video" : f.type.startsWith("image/") ? "Photo" : "Doc"}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white truncate">{f.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">({(f.size / (1024 * 1024)).toFixed(2)} MB)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedFiles(selectedFiles.filter((_, idx) => idx !== i))}
                          className="text-red-500 hover:text-red-600 p-1 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Legal confirmation & submit */}
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="legalAgreeCSR"
                  checked={agreedLegal}
                  onChange={(e) => setAgreedLegal(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700"
                />
                <label htmlFor="legalAgreeCSR" className="text-xs text-slate-700 dark:text-slate-300">
                  I confirm that the statement above is truthful to the best of my knowledge.
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-rose-500/25 flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Saving Media &amp; Submitting CSR...</span>
                    </>
                  ) : (
                    <span>Submit Official CSR Report</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* FIR 5-STEP WIZARD FORM (UNCHANGED) */
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
            
            {/* Step Progress Header for FIR */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 text-xs font-mono">
              {[1, 2, 3, 4, 5].map((step) => (
                <button
                  key={step}
                  onClick={() => setCurrentStep(step)}
                  className={`flex items-center space-x-1.5 ${
                    currentStep === step
                      ? "text-red-600 dark:text-red-400 font-bold"
                      : currentStep > step
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-400 dark:text-slate-600"
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    currentStep === step
                      ? "bg-red-600 text-white"
                      : currentStep > step
                      ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                  }`}>
                    {step}
                  </span>
                  <span className="hidden sm:inline">
                    {step === 1 ? "Complainant" : step === 2 ? "Incident" : step === 3 ? "Offence" : step === 4 ? "Evidence" : "Statement"}
                  </span>
                </button>
              ))}
            </div>

            {/* STEP 1: COMPLAINANT VERIFICATION */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white">
                  <UserCheck className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span>Step 1: Complainant KYC Verification</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <div>Name: <strong className="text-slate-900 dark:text-white">{currentUser?.name || "Verified Citizen"}</strong></div>
                  <div>Email: <strong className="text-slate-900 dark:text-white">{currentUser?.email || "Email on File"}</strong></div>
                  <div>Phone: <strong className="text-slate-900 dark:text-white">{currentUser?.phone || "Phone on File"}</strong></div>
                  <div>Address: <strong className="text-slate-900 dark:text-white">{currentUser?.address || "Registered Address"}</strong></div>
                </div>
                <div className="flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-red-500/20"
                  >
                    <span>Proceed to Incident Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: INCIDENT DETAILS */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white">
                  <MapPin className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span>Step 2: Incident Date, Time & Jurisdiction</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Incident Date *</label>
                    <input
                      type="date"
                      value={incidentDate}
                      onChange={(e) => setIncidentDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Incident Time *</label>
                    <input
                      type="time"
                      value={incidentTime}
                      onChange={(e) => setIncidentTime(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Exact Incident Location / Address *</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Near Central Metro Station Exit 2"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Police Station Jurisdiction</label>
                    <select
                      value={policeStation}
                      onChange={(e) => setPoliceStation(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    >
                      <option value="Central Town Police Station">Central Town Police Station</option>
                      <option value="North Suburban Police Station">North Suburban Police Station</option>
                      <option value="South Harbor Police Station">South Harbor Police Station</option>
                      <option value="Cyber Crime Special Cell">Cyber Crime Special Cell</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">District</label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">State</label>
                    <input
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Detailed Incident Narrative *</label>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe sequence of events, timeline, and actions taken..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Known Accused Suspects (If Any)</label>
                    <input
                      type="text"
                      value={accusedDetails}
                      onChange={(e) => setAccusedDetails(e.target.value)}
                      placeholder="Name, phone, or identity of suspect"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Unknown Suspect Physical Description</label>
                    <input
                      type="text"
                      value={unknownAccusedDetails}
                      onChange={(e) => setUnknownAccusedDetails(e.target.value)}
                      placeholder="Height, clothing, helmet, vehicle details"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                {/* Step 2 Image / Media Upload Section */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                      <Upload className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span>Upload Incident Photo / Evidence Image (Optional)</span>
                    </label>
                    <span className="text-[10px] text-slate-500 font-medium">Supported: JPG, PNG, WEBM, MP4, PDF</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*,.pdf"
                      className="hidden"
                      id="step2-image-upload"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const newFiles = Array.from(e.target.files);
                          setSelectedFiles((prev) => [...prev, ...newFiles]);
                        }
                      }}
                    />
                    <label
                      htmlFor="step2-image-upload"
                      className="w-full sm:w-auto px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md flex items-center justify-center space-x-2 transition-all shrink-0"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload Image / Browse Files</span>
                    </label>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {selectedFiles.length > 0 ? `${selectedFiles.length} file(s) attached to report` : "No image attached yet"}
                    </span>
                  </div>

                  {/* Attached files preview list */}
                  {selectedFiles.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {selectedFiles.map((f, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2 truncate">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                              {f.type.startsWith("video/") ? "Video" : f.type.startsWith("image/") ? "Photo" : "Doc"}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white truncate">{f.name}</span>
                            <span className="text-[10px] text-slate-400 shrink-0">({(f.size / (1024 * 1024)).toFixed(2)} MB)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedFiles(selectedFiles.filter((_, idx) => idx !== i))}
                            className="text-red-500 hover:text-red-600 p-1 shrink-0"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(reportType === "FIR" ? 3 : 4)}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-red-500/20"
                  >
                    <span>Proceed to Next Step</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: OFFENCE DETAILS */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <span>Step 3: Offence Classification & Financial Loss</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Crime Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    >
                      <option value="Theft & Burglary">Theft & Burglary</option>
                      <option value="Physical Assault">Physical Assault</option>
                      <option value="Cybercrime & Online Fraud">Cybercrime & Online Fraud</option>
                      <option value="Harassment & Stalking">Harassment & Stalking</option>
                      <option value="Vehicle Theft">Vehicle Theft</option>
                      <option value="Robbery & Extortion">Robbery & Extortion</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Offence Type</label>
                    <input
                      type="text"
                      value={offenceType}
                      onChange={(e) => setOffenceType(e.target.value)}
                      placeholder="e.g. Chain Snatching / Phishing"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Estimated Financial Loss (₹)</label>
                    <input
                      type="text"
                      value={lossAmount}
                      onChange={(e) => setLossAmount(e.target.value)}
                      placeholder="e.g. 55000"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Physical Injury Details (If Any)</label>
                    <input
                      type="text"
                      value={injuryDetails}
                      onChange={(e) => setInjuryDetails(e.target.value)}
                      placeholder="Minor bruises / hospital treatment"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Weapon / Threat Involved</label>
                    <input
                      type="text"
                      value={threatDetails}
                      onChange={(e) => setThreatDetails(e.target.value)}
                      placeholder="e.g. Sharp object, verbal threat"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-red-500/20"
                  >
                    <span>Proceed to Evidence & Witnesses</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: EVIDENCE & WITNESSES */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Users className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  <span>Step 4: Evidence Dropzone & Witness Statements</span>
                </div>

                {/* Evidence Dropzone */}
                <div className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-center space-y-3 bg-slate-50 dark:bg-slate-950">
                  <Upload className="w-8 h-8 text-red-600 dark:text-red-400 mx-auto" />
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">Upload Incident Evidence Photos & Videos</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Supported formats: JPG, PNG, MP4, WEBM, PDF (Saved to local disk)</div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf"
                    className="hidden"
                    id="evidence-files"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const newFiles = Array.from(e.target.files);
                        setSelectedFiles((prev) => [...prev, ...newFiles]);
                      }
                    }}
                  />
                  <label htmlFor="evidence-files" className="inline-block px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md transition-all">
                    Browse Evidence Files
                  </label>

                  {/* Selected Files List */}
                  {selectedFiles.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-left">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                        Selected Files ({selectedFiles.length})
                      </span>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {selectedFiles.map((f, i) => (
                          <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                            <div className="flex items-center space-x-2 truncate">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                {f.type.startsWith("video/") ? "Video" : f.type.startsWith("image/") ? "Photo" : "Doc"}
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-white truncate">{f.name}</span>
                              <span className="text-[10px] text-slate-400">({(f.size / (1024 * 1024)).toFixed(2)} MB)</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedFiles(selectedFiles.filter((_, idx) => idx !== i))}
                              className="text-red-500 hover:text-red-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Witness Rows */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Witness Details</span>
                    <button
                      type="button"
                      onClick={addWitnessRow}
                      className="px-3 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-red-600 dark:text-red-400 text-xs font-semibold rounded-lg flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Witness</span>
                    </button>
                  </div>

                  {witnesses.map((w, index) => (
                    <div key={index} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 relative">
                      {witnesses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeWitnessRow(index)}
                          className="absolute top-3 right-3 text-red-500 hover:text-red-600 text-xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          placeholder="Witness Name"
                          value={w.name}
                          onChange={(e) => handleWitnessChange(index, "name", e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="tel"
                          placeholder="Contact Phone"
                          value={w.phone}
                          onChange={(e) => handleWitnessChange(index, "phone", e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          placeholder="Residential Address"
                          value={w.address}
                          onChange={(e) => handleWitnessChange(index, "address", e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Witness Statement Summary"
                        value={w.statement}
                        onChange={(e) => handleWitnessChange(index, "statement", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(reportType === "FIR" ? 3 : 2)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-2 shadow-md shadow-red-500/20"
                  >
                    <span>Proceed to Statement & Legal Declaration</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: STATEMENT & LEGAL DECLARATION */}
            {currentStep === 5 && (
              <form onSubmit={handleSubmitReport} className="space-y-6">
                <div className="flex items-center space-x-2 text-sm font-bold text-slate-900 dark:text-white">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span>Step 5: Written Declaration & Submission</span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 block">Written Complainant Declaration *</label>
                  <textarea
                    required
                    rows={3}
                    value={declaration}
                    onChange={(e) => setDeclaration(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="legalAgree"
                    checked={agreedLegal}
                    onChange={(e) => setAgreedLegal(e.target.checked)}
                    className="w-4 h-4 rounded text-red-600 focus:ring-red-500 bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700"
                  />
                  <label htmlFor="legalAgree" className="text-xs text-slate-700 dark:text-slate-300">
                    I confirm that the statement above is truthful and understand that false police reporting is punishable under law.
                  </label>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(reportType === "FIR" ? 4 : 2)}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-red-500/25 flex items-center space-x-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>Saving Evidence &amp; Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Official {reportType}</span>
                    )}
                  </button>
                </div>
              </form>
            )}

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
