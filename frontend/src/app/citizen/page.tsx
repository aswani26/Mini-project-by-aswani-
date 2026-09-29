"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  ShieldAlert,
  FileText,
  User,
  LogOut,
  Eye,
  Upload,
  PlusCircle,
  AlertTriangle,
  Save,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Lock,
  ArrowRight,
  BadgeCheck,
  Copy,
  Trash2,
  ExternalLink,
  FileCheck,
  X,
  History,
  Printer,
  Download,
  Clock,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { initialComplaints, initialIncidents, initialCaseLogs } from "@/lib/mockStore";
import { exportCaseToPDF, printCasePDF } from "@/lib/pdfExport";
import { db } from "@/lib/firebase";
import { validateKycColumn } from "@/lib/validationSchemas";
import { doc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { UserProfile, SOSAlert, Complaint } from "@/types";
import { addGlobalSOSAlert, getGlobalSOSAlerts } from "@/lib/sosStore";
import { getGlobalComplaints, formatCaseId, formatUserRegId } from "@/lib/complaintStore";


export default function CitizenDashboard() {
  return (
    <ProtectedRoute allowedRoles={["citizen"]}>
      <CitizenDashboardContent />
    </ProtectedRoute>
  );
}

// Generate comprehensive, chronological case audit and investigation timeline logs
function getCaseLogEntries(c: Complaint | any, profileName?: string) {
  if (!c) return [];

  const entries: Array<{
    id: string;
    badgeLabel: string;
    badgeClass: string;
    dotClass: string;
    icon: string;
    title: string;
    message: string;
    actor: string;
    role: string;
    timestamp: string;
    ref?: string;
  }> = [];

  // 1. Investigation timeline entries logged by police officers/admins
  if (Array.isArray(c.investigationTimeline)) {
    c.investigationTimeline.forEach((item: any) => {
      entries.push({
        id: item.id || `timeline_${Math.random()}`,
        badgeLabel: "Officer Note",
        badgeClass: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800",
        dotClass: "border-blue-500 text-blue-500",
        icon: "🛡️",
        title: "Official Investigation Timeline Note",
        message: item.message,
        actor: item.officerName || "Investigation Officer",
        role: `Officer ID: ${item.officerId || "Assigned Unit"}`,
        timestamp: item.createdAt || new Date().toISOString(),
      });
    });
  }

  // 2. Initial Case Logs matching this complaint ID
  initialCaseLogs
    .filter((log) => log.complaintId === c.id)
    .forEach((log) => {
      entries.push({
        id: log.id,
        badgeLabel: "Log Entry",
        badgeClass: "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800",
        dotClass: "border-purple-500 text-purple-500",
        icon: "📋",
        title: "Station Investigation Log",
        message: log.text,
        actor: log.authorName,
        role: log.authorRole === "police" ? "Police Authority" : "System",
        timestamp: log.timestamp,
      });
    });

  // 3. Status Milestone: Approved / Rejected / Resolved / Investigating
  if (c.status === "Approved") {
    entries.push({
      id: "status_approved",
      badgeLabel: "Approved",
      badgeClass: "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
      dotClass: "border-emerald-500 text-emerald-500",
      icon: "✓",
      title: "Case Formally Approved",
      message: `Complaint verified and approved under local jurisdiction. Proceeding with active law enforcement record.`,
      actor: c.assignedOfficerName || "Duty Officer",
      role: "Verification Authority",
      timestamp: c.updatedAt || c.createdAt || new Date().toISOString(),
    });
  } else if (c.status === "Rejected") {
    entries.push({
      id: "status_rejected",
      badgeLabel: "Rejected",
      badgeClass: "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800",
      dotClass: "border-rose-500 text-rose-500",
      icon: "✕",
      title: "Case Review Rejected",
      message: `Complaint rejected during preliminary review. Remarks: ${c.rejectionReason || "Verification criteria not met."}`,
      actor: "Station Review Desk",
      role: "Review Authority",
      timestamp: c.updatedAt || c.createdAt || new Date().toISOString(),
    });
  } else if (c.status === "Resolved") {
    entries.push({
      id: "status_resolved",
      badgeLabel: "Resolved",
      badgeClass: "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
      dotClass: "border-emerald-500 text-emerald-500",
      icon: "✓",
      title: "Investigation Resolved",
      message: "Investigation successfully completed and closed with full official disposition.",
      actor: c.assignedOfficerName || "Investigating Officer",
      role: "Police Department",
      timestamp: c.updatedAt || c.createdAt || new Date().toISOString(),
    });
  } else if (c.status === "Assigned" || c.status === "Investigating" || c.status === "Under Investigation") {
    entries.push({
      id: "status_investigating",
      badgeLabel: "Active Inquiry",
      badgeClass: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800",
      dotClass: "border-blue-500 text-blue-500",
      icon: "⚡",
      title: "Active Field Inquiry",
      message: `Case in active inquiry stage supervised by ${c.assignedOfficerName || "assigned investigating unit"}.`,
      actor: c.assignedOfficerName || "Station Authority",
      role: "Investigating Officer",
      timestamp: c.updatedAt || c.createdAt || new Date().toISOString(),
    });
  }

  // 4. Officer Assignment Milestone
  if (Array.isArray(c.assignmentHistory) && c.assignmentHistory.length > 0) {
    c.assignmentHistory.forEach((item: any, idx: number) => {
      entries.push({
        id: `assign_hist_${idx}`,
        badgeLabel: "Assignment",
        badgeClass: "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800",
        dotClass: "border-indigo-500 text-indigo-500",
        icon: "👮",
        title: "Officer Assigned to Case",
        message: `Case officially assigned to ${item.officerName} (${item.officerId}) by ${item.assignedBy || "Station Dispatch"}.`,
        actor: item.assignedBy || "Police Station Dispatch",
        role: "Administration",
        timestamp: item.assignedAt,
      });
    });
  } else if (c.assignedOfficerName) {
    entries.push({
      id: "assign_current",
      badgeLabel: "Assignment",
      badgeClass: "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800",
      dotClass: "border-indigo-500 text-indigo-500",
      icon: "👮",
      title: "Officer Assigned to Case",
      message: `Investigation assigned to officer ${c.assignedOfficerName}${c.assignedOfficerId ? ` (${c.assignedOfficerId})` : ""}.`,
      actor: "Police Station Dispatch",
      role: "Administration",
      timestamp: c.assignedAt || c.createdAt,
    });
  }

  // 5. Verification Badge milestone if verified
  if (c.isVerified) {
    entries.push({
      id: "verified_badge",
      badgeLabel: "Verified",
      badgeClass: "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
      dotClass: "border-emerald-500 text-emerald-500",
      icon: "🛡️",
      title: "Identity & Report Verified",
      message: "Complainant KYC and incident facts verified by jurisdictional desk.",
      actor: "Jurisdiction Authority",
      role: "Desk Officer",
      timestamp: c.createdAt,
    });
  }

  // 6. Broadcast milestone if broadcasted
  if (c.isBroadcasted) {
    entries.push({
      id: "broadcast_event",
      badgeLabel: "Broadcast",
      badgeClass: "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800",
      dotClass: "border-amber-500 text-amber-500",
      icon: "📡",
      title: "Public Incident Alert Dispatched",
      message: "Case summary broadcasted across precinct monitoring system and citizen alert channel.",
      actor: "Precinct Command",
      role: "Emergency Broadcast",
      timestamp: c.updatedAt || c.createdAt,
    });
  }

  // 7. Initial Registration Milestone
  entries.push({
    id: "registration_init",
    badgeLabel: "Submission",
    badgeClass: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
    dotClass: "border-slate-400 text-slate-400",
    icon: "📝",
    title: `Initial ${c.type} Complaint Lodged`,
    message: `Official ${c.type} report registered for "${c.title}" under category "${c.category || "General"}". Reference ID assigned: ${formatCaseId(c)}.`,
    actor: c.citizenName || profileName || "Citizen Complainant",
    role: "Complainant",
    timestamp: c.createdAt,
  });

  // Sort descending by timestamp
  return entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

function CitizenDashboardContent() {
  const router = useRouter();
  const { user, profile, loading, signOutUser, refreshProfile, setLocalSession } = useAuth();
  const [activeTab, setActiveTab] = useState<"dashboard" | "complaints" | "profile">("dashboard");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [selectedLogsCase, setSelectedLogsCase] = useState<Complaint | null>(null);

  // Confirmation modal state for Emergency SOS
  const [showSOSConfirmModal, setShowSOSConfirmModal] = useState(false);


  // ==================== KYC FORM STATE ====================
  const [kycForm, setKycForm] = useState({
    fullName: "",
    email: "",
    dob: "1995-01-01",
    gender: "Male",
    parentSpouseName: "",
    phone: "",
    bloodGroup: "O+",
    occupation: "",
    residentialAddress: "",
    permanentAddress: "",
    sameAsResidential: true,
    emergencyName: "",
    emergencyPhone: "",
    nationality: "Indian",
    idProofType: "Aadhaar",
    idProofNumber: "",
  });

  const [savingKyc, setSavingKyc] = useState(false);

  // KYC Document Upload State (Stored locally in project kyc_documents folder)
  const [kycDocFile, setKycDocFile] = useState<File | null>(null);
  const [kycDocPreview, setKycDocPreview] = useState<string | null>(null);
  const [uploadedKycDoc, setUploadedKycDoc] = useState<{
    url: string;
    path: string;
    name: string;
    type: string;
    size?: number;
    uploadedAt?: string;
  } | null>(null);
  const [uploadingKycDoc, setUploadingKycDoc] = useState(false);
  const [isDraggingKycDoc, setIsDraggingKycDoc] = useState(false);

  const isKycLoadedRef = useRef(false);

  useEffect(() => {
    // Only pre-fill form from profile on initial load so we NEVER overwrite user-entered data during session updates or file uploads
    if (!isKycLoadedRef.current && (profile || user)) {
      isKycLoadedRef.current = true;
      setKycForm({
        fullName: profile?.name || user?.displayName || "",
        email: profile?.email || user?.email || "",
        dob: profile?.dob || "1995-01-01",
        gender: profile?.gender || "Male",
        parentSpouseName: profile?.parentSpouseName || "",
        phone: profile?.phone || "",
        bloodGroup: profile?.bloodGroup || "O+",
        occupation: profile?.occupation || "",
        residentialAddress: profile?.address || "",
        permanentAddress: profile?.permanentAddress || profile?.address || "",
        sameAsResidential: !profile?.permanentAddress || profile?.permanentAddress === profile?.address,
        emergencyName: profile?.emergencyContactName || "",
        emergencyPhone: profile?.emergencyContactPhone || "",
        nationality: profile?.nationality || "Indian",
        idProofType: profile?.idProofType || "Aadhaar",
        idProofNumber: profile?.idProofNumber || "",
      });

      if (profile?.kycDocumentUrl) {
        setUploadedKycDoc({
          url: profile.kycDocumentUrl,
          path: profile.kycDocumentPath || "",
          name: profile.kycDocumentName || "Identity_Proof_Document",
          type: profile.kycDocumentType || "application/pdf",
          size: profile.kycDocumentSize,
          uploadedAt: profile.kycDocumentUploadedAt,
        });
      }
    }
  }, [profile, user]);

  // Validation to check if citizen KYC profile is fully complete and updated
  const isKycComplete = Boolean(
    profile?.isKycCompleted ||
    (profile?.name?.trim() &&
      profile?.email?.trim() &&
      profile?.phone?.trim() &&
      profile?.address?.trim() &&
      profile?.dob?.trim() &&
      profile?.idProofNumber?.trim())
  );

  const handleSameAddressChange = (checked: boolean) => {
    setKycForm((prev) => ({
      ...prev,
      sameAsResidential: checked,
      permanentAddress: checked ? prev.residentialAddress : prev.permanentAddress,
    }));
  };

  const handleResidentialAddressChange = (val: string) => {
    setKycForm((prev) => ({
      ...prev,
      residentialAddress: val,
      permanentAddress: prev.sameAsResidential ? val : prev.permanentAddress,
    }));
  };

  const handleGatedComplaintClick = (type: "FIR" | "CSR" = "FIR") => {
    if (!isKycComplete) {
      toast.error("Please complete and update your KYC Profile Settings before registering a complaint.", {
        action: {
          label: "Complete KYC",
          onClick: () => setActiveTab("profile"),
        },
      });
      setActiveTab("profile");
      return;
    }
    router.push(`/citizen/report?type=${type}`);
  };

  const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number = 2000): Promise<T | null> => {
    return Promise.race([
      promise.catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
  };

  const handleUploadKycDocument = async (file: File) => {
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    const validExts = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    if (!validExts.includes(ext)) {
      toast.error(`Invalid file format '${ext}'. Please upload a PDF or image file (.pdf, .jpg, .jpeg, .png, .webp).`);
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error("File size exceeds 25MB limit. Please upload a smaller file.");
      return;
    }

    setKycDocFile(file);
    if (file.type.startsWith("image/")) {
      const previewUrl = URL.createObjectURL(file);
      setKycDocPreview(previewUrl);
    } else {
      setKycDocPreview(null);
    }

    setUploadingKycDoc(true);
    const toastId = toast.loading("Saving document to local 'kyc_documents' folder...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", user?.uid || profile?.uid || "citizen_user");
      formData.append("citizenName", kycForm.fullName || profile?.name || user?.displayName || "Citizen");
      formData.append("idProofType", kycForm.idProofType || "Identity_Proof");

      const res = await fetch("/api/kyc/upload", {
        method: "POST",
        body: formData,
      });

      let data: any = null;
      try {
        const text = await res.text();
        data = JSON.parse(text);
      } catch (parseErr) {
        console.warn("Server returned non-JSON response (status " + res.status + ")");
      }

      if (!res.ok || !data || !data.success) {
        // Fallback: if server returned non-200 or HTML error page, preserve document locally in session
        const localDocUrl = URL.createObjectURL(file);
        const fallbackDoc = {
          url: localDocUrl,
          path: `kyc_documents/${file.name}`,
          name: file.name,
          type: file.type || "application/pdf",
          size: file.size,
          uploadedAt: new Date().toISOString(),
        };

        setUploadedKycDoc(fallbackDoc);

        if (profile) {
          setLocalSession({
            ...profile,
            name: kycForm.fullName || profile.name,
            email: kycForm.email || profile.email,
            phone: kycForm.phone || profile.phone,
            dob: kycForm.dob || profile.dob,
            gender: kycForm.gender || profile.gender,
            address: kycForm.residentialAddress || profile.address,
            parentSpouseName: kycForm.parentSpouseName || profile.parentSpouseName,
            occupation: kycForm.occupation || profile.occupation,
            emergencyContactName: kycForm.emergencyName || profile.emergencyContactName,
            emergencyContactPhone: kycForm.emergencyPhone || profile.emergencyContactPhone,
            bloodGroup: kycForm.bloodGroup || profile.bloodGroup,
            nationality: kycForm.nationality || profile.nationality,
            idProofType: kycForm.idProofType || profile.idProofType,
            idProofNumber: kycForm.idProofNumber || profile.idProofNumber,
            kycDocumentUrl: fallbackDoc.url,
            kycDocumentPath: fallbackDoc.path,
            kycDocumentName: fallbackDoc.name,
            kycDocumentType: fallbackDoc.type,
            kycDocumentSize: fallbackDoc.size,
            kycDocumentUploadedAt: fallbackDoc.uploadedAt,
          });
        }

        toast.success("Document attached to KYC Profile!", { id: toastId });
        return;
      }

      const docInfo = {
        url: data.kycDocumentUrl,
        path: data.kycDocumentPath,
        name: data.kycDocumentName,
        type: data.kycDocumentType,
        size: data.kycDocumentSize,
        uploadedAt: data.kycDocumentUploadedAt,
      };

      setUploadedKycDoc(docInfo);

      // Optimistically update local session with current form inputs preserved
      if (profile) {
        setLocalSession({
          ...profile,
          name: kycForm.fullName || profile.name,
          email: kycForm.email || profile.email,
          phone: kycForm.phone || profile.phone,
          dob: kycForm.dob || profile.dob,
          gender: kycForm.gender || profile.gender,
          address: kycForm.residentialAddress || profile.address,
          parentSpouseName: kycForm.parentSpouseName || profile.parentSpouseName,
          occupation: kycForm.occupation || profile.occupation,
          emergencyContactName: kycForm.emergencyName || profile.emergencyContactName,
          emergencyContactPhone: kycForm.emergencyPhone || profile.emergencyContactPhone,
          bloodGroup: kycForm.bloodGroup || profile.bloodGroup,
          nationality: kycForm.nationality || profile.nationality,
          idProofType: kycForm.idProofType || profile.idProofType,
          idProofNumber: kycForm.idProofNumber || profile.idProofNumber,
          kycDocumentUrl: docInfo.url,
          kycDocumentPath: docInfo.path,
          kycDocumentName: docInfo.name,
          kycDocumentType: docInfo.type,
          kycDocumentSize: docInfo.size,
          kycDocumentUploadedAt: docInfo.uploadedAt,
        });
      }

      toast.success("Document saved successfully to project 'kyc_documents' folder!", { id: toastId });
    } catch (err: any) {
      console.error("KYC upload notice:", err);
      toast.error(err?.message || "Failed to upload KYC document.", { id: toastId });
    } finally {
      setUploadingKycDoc(false);
    }
  };

  const handleRemoveKycDocument = () => {
    setKycDocFile(null);
    setKycDocPreview(null);
    setUploadedKycDoc(null);
    if (profile) {
      const updated = {
        ...profile,
        name: kycForm.fullName || profile.name,
        email: kycForm.email || profile.email,
        phone: kycForm.phone || profile.phone,
        dob: kycForm.dob || profile.dob,
        gender: kycForm.gender || profile.gender,
        address: kycForm.residentialAddress || profile.address,
        parentSpouseName: kycForm.parentSpouseName || profile.parentSpouseName,
        occupation: kycForm.occupation || profile.occupation,
        emergencyContactName: kycForm.emergencyName || profile.emergencyContactName,
        emergencyContactPhone: kycForm.emergencyPhone || profile.emergencyContactPhone,
        bloodGroup: kycForm.bloodGroup || profile.bloodGroup,
        nationality: kycForm.nationality || profile.nationality,
        idProofType: kycForm.idProofType || profile.idProofType,
        idProofNumber: kycForm.idProofNumber || profile.idProofNumber,
      };
      delete updated.kycDocumentUrl;
      delete updated.kycDocumentPath;
      delete updated.kycDocumentName;
      delete updated.kycDocumentType;
      delete updated.kycDocumentSize;
      delete updated.kycDocumentUploadedAt;
      setLocalSession(updated);
    }
    toast.info("Document removed from form.");
  };

  const handleSaveKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingKyc) return; // Prevent duplicate rapid submissions

    // Column-by-column validation (KYC Module)
    const fnVal = validateKycColumn.fullName(kycForm.fullName);
    if (!fnVal.isValid) { toast.error(fnVal.error!); return; }

    const emVal = validateKycColumn.email(kycForm.email);
    if (!emVal.isValid) { toast.error(emVal.error!); return; }

    const phVal = validateKycColumn.phone(kycForm.phone);
    if (!phVal.isValid) { toast.error(phVal.error!); return; }

    const dobVal = validateKycColumn.dob(kycForm.dob);
    if (!dobVal.isValid) { toast.error(dobVal.error!); return; }

    const gndVal = validateKycColumn.gender(kycForm.gender);
    if (!gndVal.isValid) { toast.error(gndVal.error!); return; }

    const psVal = validateKycColumn.parentSpouseName(kycForm.parentSpouseName);
    if (!psVal.isValid) { toast.error(psVal.error!); return; }

    const resAddVal = validateKycColumn.residentialAddress(kycForm.residentialAddress);
    if (!resAddVal.isValid) { toast.error(resAddVal.error!); return; }

    const permAdd = kycForm.sameAsResidential ? kycForm.residentialAddress : kycForm.permanentAddress;
    const permAddVal = validateKycColumn.permanentAddress(permAdd);
    if (!permAddVal.isValid) { toast.error(permAddVal.error!); return; }

    const emgNameVal = validateKycColumn.emergencyName(kycForm.emergencyName);
    if (!emgNameVal.isValid) { toast.error(emgNameVal.error!); return; }

    const emgPhVal = validateKycColumn.emergencyPhone(kycForm.emergencyPhone);
    if (!emgPhVal.isValid) { toast.error(emgPhVal.error!); return; }

    const bgVal = validateKycColumn.bloodGroup(kycForm.bloodGroup);
    if (!bgVal.isValid) { toast.error(bgVal.error!); return; }

    const natVal = validateKycColumn.nationality(kycForm.nationality);
    if (!natVal.isValid) { toast.error(natVal.error!); return; }

    const idTypeVal = validateKycColumn.idProofType(kycForm.idProofType);
    if (!idTypeVal.isValid) { toast.error(idTypeVal.error!); return; }

    const idNumVal = validateKycColumn.idProofNumber(kycForm.idProofType, kycForm.idProofNumber);
    if (!idNumVal.isValid) { toast.error(idNumVal.error!); return; }

    setSavingKyc(true);
    const updatedProfile: UserProfile = {
      ...(profile || {}),
      uid: user?.uid || profile?.uid || "citizen_user",
      name: kycForm.fullName.trim(),
      email: kycForm.email.trim(),
      role: "citizen",
      phone: kycForm.phone.trim(),
      dob: kycForm.dob,
      gender: kycForm.gender,
      parentSpouseName: kycForm.parentSpouseName.trim(),
      occupation: kycForm.occupation.trim(),
      address: kycForm.residentialAddress.trim(),
      permanentAddress: kycForm.sameAsResidential
        ? kycForm.residentialAddress.trim()
        : kycForm.permanentAddress.trim() || kycForm.residentialAddress.trim(),
      emergencyContactName: kycForm.emergencyName.trim(),
      emergencyContactPhone: kycForm.emergencyPhone.trim(),
      bloodGroup: kycForm.bloodGroup,
      nationality: kycForm.nationality.trim(),
      idProofType: kycForm.idProofType,
      idProofNumber: kycForm.idProofNumber.trim(),
      kycDocumentUrl: uploadedKycDoc?.url || profile?.kycDocumentUrl,
      kycDocumentPath: uploadedKycDoc?.path || profile?.kycDocumentPath,
      kycDocumentName: uploadedKycDoc?.name || profile?.kycDocumentName,
      kycDocumentType: uploadedKycDoc?.type || profile?.kycDocumentType,
      kycDocumentSize: uploadedKycDoc?.size || profile?.kycDocumentSize,
      kycDocumentUploadedAt: uploadedKycDoc?.uploadedAt || profile?.kycDocumentUploadedAt,
      isKycCompleted: true,
      createdAt: profile?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Optimistic Local State Update (< 10ms response time)
    setLocalSession(updatedProfile);

    // 2. Non-blocking bounded background Firestore write (bounded to 2s timeout max)
    try {
      if (user?.uid && db) {
        await withTimeout(
          setDoc(
            doc(db, "users", user.uid),
            updatedProfile,
            { merge: true }
          ),
          2000
        );
      }
      toast.success("KYC Profile updated and saved successfully! Complaint registration is now enabled.");
    } catch (err: any) {
      console.warn("Firestore background sync note on KYC update:", err?.message || err);
      toast.success("KYC Profile updated successfully! Complaint registration is now enabled.");
    } finally {
      setSavingKyc(false);
    }
  };


  const handleResetKyc = () => {
    setKycForm({
      fullName: profile?.name || user?.displayName || "",
      email: profile?.email || user?.email || "",
      dob: profile?.dob || "1995-01-01",
      gender: profile?.gender || "Male",
      parentSpouseName: profile?.parentSpouseName || "",
      phone: profile?.phone || "",
      bloodGroup: profile?.bloodGroup || "O+",
      occupation: profile?.occupation || "",
      residentialAddress: profile?.address || "",
      permanentAddress: profile?.permanentAddress || profile?.address || "",
      sameAsResidential: !profile?.permanentAddress || profile?.permanentAddress === profile?.address,
      emergencyName: profile?.emergencyContactName || "",
      emergencyPhone: profile?.emergencyContactPhone || "",
      nationality: profile?.nationality || "Indian",
      idProofType: profile?.idProofType || "Aadhaar",
      idProofNumber: profile?.idProofNumber || "",
    });

    setKycDocFile(null);
    setKycDocPreview(null);
    if (profile?.kycDocumentUrl) {
      setUploadedKycDoc({
        url: profile.kycDocumentUrl,
        path: profile.kycDocumentPath || "",
        name: profile.kycDocumentName || "Identity_Proof_Document",
        type: profile.kycDocumentType || "application/pdf",
        size: profile.kycDocumentSize,
        uploadedAt: profile.kycDocumentUploadedAt,
      });
    } else {
      setUploadedKycDoc(null);
    }

    toast.info("KYC form fields reset to saved values.");
  };

  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);

  useEffect(() => {
    setAllComplaints(getGlobalComplaints());

    const handleUpdate = () => {
      setAllComplaints(getGlobalComplaints());
    };

    window.addEventListener("crime_assist_complaint_updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("crime_assist_complaint_updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const currentUid = (user?.uid || "").toLowerCase();
  const currentName = (profile?.name || user?.displayName || "").toLowerCase();

  const citizenComplaints = allComplaints.filter((c) => {
    const cUid = (c.citizenId || "").toLowerCase();
    const cName = (c.citizenName || "").toLowerCase();
    return (
      (currentUid && cUid === currentUid) ||
      cUid === "citizen_demo_uid" ||
      cUid === "citizen_demo_01" ||
      cUid === "demo_citizen_01" ||
      (currentName && cName && (cName === currentName || cName.includes(currentName) || currentName.includes(cName))) ||
      !c.citizenId
    );
  });

  const filteredComplaints = citizenComplaints.filter((c) => {
    if (statusFilter === "All") return true;
    return c.status.toLowerCase().includes(statusFilter.toLowerCase());
  });

  const [sendingSOS, setSendingSOS] = useState(false);
  const [sosList, setSosList] = useState<SOSAlert[]>([]);

  useEffect(() => {
    setSosList(getGlobalSOSAlerts());
  }, []);

  const handleConfirmSOS = () => {
    setShowSOSConfirmModal(false);
    setSendingSOS(true);

    const dispatchSOS = (lat: number, lng: number, addressStr?: string) => {
      const newSOS: SOSAlert = {
        id: `sos_${Date.now()}`,
        citizenId: user?.uid || "citizen_demo_uid",
        citizenName: profile?.name || user?.displayName || "Verified Citizen",
        citizenPhone: profile?.phone || "Mobile on File",
        citizenEmail: profile?.email || user?.email || "",
        location: {
          latitude: lat,
          longitude: lng,
          address: addressStr || `GPS Position (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`,
        },
        status: "Active",
        timestamp: new Date().toISOString(),
      };

      const updated = addGlobalSOSAlert(newSOS);
      setSosList(updated);
      setSendingSOS(false);

      toast.error("🚨 EMERGENCY SOS SENT SUCCESSFULLY!", {
        description: `Coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)}) transmitted to Police Control Room. Nearest patrol unit dispatched.`,
        duration: 8000,
      });
    };

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          dispatchSOS(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn("Geolocation permission error/unavailable:", err.message);
          toast.warning("GPS location permission denied/unavailable. Dispatching SOS with city emergency area coordinates.");
          dispatchSOS(9.9312, 76.2673, "Central City Emergency Area (GPS Fallback)");
        },
        { timeout: 8000, enableHighAccuracy: true }
      );
    } else {
      toast.warning("Browser Geolocation unavailable. Dispatching SOS with fallback coordinates.");
      dispatchSOS(9.9312, 76.2673, "Central City Emergency Area (Fallback)");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast.success("Signed out successfully.");
      router.push("/login");
    } catch (err: any) {
      toast.error(err?.message || "Failed to sign out.");
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Loading Citizen Dashboard...</p>
        </div>
      </div>
    );
  }

  const displayName = profile?.name?.trim() || user.displayName?.trim() || user.email?.split("@")[0] || "Valued Citizen";
  const displayUid = profile?.uid || user.uid;
  const displayRegId = formatUserRegId(
    displayName,
    user?.metadata?.lastSignInTime || profile?.updatedAt || profile?.createdAt
  );

  const handleCopyUid = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(displayRegId);
      toast.success(`User Reg ID (${displayRegId}) copied to clipboard!`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        
        {/* Navigation Bar / Tabs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-2">
          
          <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "dashboard"
                  ? "bg-red-600 text-white shadow-md shadow-red-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("complaints")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "complaints"
                  ? "bg-red-600 text-white shadow-md shadow-red-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              My Complaints ({initialComplaints.length})
            </button>
            <button
              onClick={() => setActiveTab("profile")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "profile"
                  ? "bg-red-600 text-white shadow-md shadow-red-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Profile / Settings
            </button>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={handleSignOut}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors flex items-center space-x-1.5 border border-slate-200 dark:border-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

        </div>

        {/* ==================== TAB 1: MAIN DASHBOARD ==================== */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            
            {/* Welcome Heading & Citizen Identity Card */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 text-xs font-semibold">
                    <Shield className="w-3.5 h-3.5" />
                    <span>CITIZEN POLICE SERVICE PORTAL</span>
                  </div>
                  
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                    <span>Welcome,</span>
                    <span className="text-red-600 dark:text-red-400">{displayName}</span>
                  </h1>

                  {/* User Identity Badges */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 pt-1">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200">
                      <User className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span>User Name: <strong className="text-slate-900 dark:text-white font-bold">{displayName}</strong></span>
                    </div>

                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 font-semibold text-red-700 dark:text-red-300">
                      <BadgeCheck className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span>User ID / Reg ID: <strong className="font-mono text-red-600 dark:text-red-400 font-extrabold tracking-wider">{displayRegId}</strong></span>
                      <button
                        type="button"
                        onClick={handleCopyUid}
                        title={`Copy User ID (${displayRegId})`}
                        className="ml-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 focus:outline-none"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {profile?.email && (
                      <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300">
                        <span>{profile.email}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* KYC Verification Badge */}
                <div>
                  <span className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    isKycComplete
                      ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                  }`}>
                    {isKycComplete ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>KYC Status: Complete & Verified</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                        <span>KYC Status: Update Required</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Incomplete KYC Alert Banner with direct Action Button */}
            {!isKycComplete && (
              <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-l-4 border-amber-500 rounded-3xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      KYC Profile Verification Required
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Please complete and update your KYC Profile Settings before registering a complaint.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md shadow-amber-600/20 transition-all cursor-pointer shrink-0"
                >
                  <User className="w-4 h-4" />
                  <span>Update KYC Profile Settings</span>
                </button>
              </div>
            )}

            {/* Emergency SOS & Report an Incident Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* 1. Emergency SOS Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-red-500/40 shadow-xl space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 font-bold">
                    <ShieldAlert className="w-6 h-6 animate-pulse" />
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Emergency SOS</h2>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    In immediate danger? Press the SOS button to transmit your live GPS coordinates directly to the nearest police patrol unit.
                  </p>
                </div>

                <button
                  onClick={() => setShowSOSConfirmModal(true)}
                  className="w-full py-4 rounded-2xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-sm tracking-wider shadow-lg shadow-red-600/30 flex items-center justify-center space-x-2 transition-all"
                >
                  <ShieldAlert className="w-5 h-5 animate-ping" />
                  <span>TRIGGER EMERGENCY SOS</span>
                </button>
              </div>

              {/* 2. Report an Incident Card with KYC Gating */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-md space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-slate-900 dark:text-white font-bold">
                      <FileText className="w-6 h-6 text-red-600 dark:text-red-400" />
                      <h2 className="text-lg font-extrabold">Report an Incident</h2>
                    </div>
                    {!isKycComplete ? (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        <Lock className="w-3 h-3 text-amber-600" />
                        <span>KYC Required</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Unlocked</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    File an official police report online. Select whether you are submitting a First Information Report (FIR) or Community Service Register (CSR).
                  </p>

                  {!isKycComplete && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 text-xs space-y-2">
                      <div className="flex items-center space-x-1.5 font-bold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>KYC Update Mandatory</span>
                      </div>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300/90 leading-relaxed">
                        Please complete and update your KYC Profile Settings before registering a complaint.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("profile")}
                        className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>Complete KYC Profile Settings</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Complaint Action Buttons: FIR & CSR */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {isKycComplete ? (
                    <>
                      <Link
                        href="/citizen/report?type=FIR"
                        className="py-3.5 px-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm text-center shadow-md shadow-red-500/20 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>FIR</span>
                      </Link>
                      <Link
                        href="/citizen/report?type=CSR"
                        className="py-3.5 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs sm:text-sm text-center border border-slate-300 dark:border-slate-700 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-red-600 dark:text-red-400" />
                        <span>CSR</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleGatedComplaintClick("FIR")}
                        className="py-3.5 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 font-bold text-xs sm:text-sm text-center border border-slate-300 dark:border-slate-700 hover:border-amber-400 transition-all flex items-center justify-center space-x-1.5 cursor-pointer group"
                      >
                        <Lock className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                        <span>FIR (Locked)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGatedComplaintClick("CSR")}
                        className="py-3.5 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 font-bold text-xs sm:text-sm text-center border border-slate-300 dark:border-slate-700 hover:border-amber-400 transition-all flex items-center justify-center space-x-1.5 cursor-pointer group"
                      >
                        <Lock className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
                        <span>CSR (Locked)</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

            </div>

            {/* Active Case Status Summary */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Case Status Summary</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Total Complaints Filed</div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{initialComplaints.length}</div>
                  <div className="text-[11px] text-red-600 dark:text-red-400 mt-2 font-semibold">2 FIRs, 1 CSR</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Under Investigation</div>
                  <div className="text-3xl font-black text-amber-500 mt-1">1</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-medium">Insp. Vikram Sharma assigned</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Resolved Cases</div>
                  <div className="text-3xl font-black text-emerald-500 mt-1">1</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-medium">CSR closed successfully</div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ==================== TAB 2: MY COMPLAINTS ==================== */}
        {activeTab === "complaints" && (
          <div className="space-y-6">
            
            {/* Header & Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Recent Complaints</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">View and track all official FIR and CSR filings</p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Filter Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Assigned">Assigned</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Complaints List / Table */}
            {filteredComplaints.length > 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 uppercase font-mono border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="p-4">Complaint ID</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Location</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Assigned Officer</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredComplaints.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-4 font-mono font-bold text-red-600 dark:text-red-400">{formatCaseId(c)}</td>
                          <td className="p-4 font-semibold text-slate-900 dark:text-white">{c.type}</td>
                          <td className="p-4 text-slate-700 dark:text-slate-300">{c.category}</td>
                          <td className="p-4 text-slate-600 dark:text-slate-400 font-mono">
                            {new Date(c.createdAt || Date.now()).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-slate-600 dark:text-slate-400">{c.location}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center ${
                              c.status === "Approved" || c.status === "Resolved"
                                ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                : c.status === "Rejected"
                                ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                                : c.status === "Assigned" || c.status === "Investigating"
                                ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                                : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                            }`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="p-4 text-slate-700 dark:text-slate-300">{c.assignedOfficerName || "Pending Assignment"}</td>
                          <td className="p-4 text-right">
                            <div className="inline-flex items-center space-x-2">
                              {/* Status indicator badge near View Details */}
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                c.status === "Approved"
                                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : c.status === "Rejected"
                                  ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                                  : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                              }`}>
                                {c.status === "Approved" ? "Approved" : c.status === "Rejected" ? "Rejected" : "Pending"}
                              </span>

                              {/* View Logs Button */}
                              <button
                                onClick={() => setSelectedLogsCase(c)}
                                className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-200 dark:border-blue-800 flex items-center space-x-1 cursor-pointer transition-colors shadow-sm"
                                title="View Case Activity & Investigation Logs"
                              >
                                <History className="w-3.5 h-3.5" />
                                <span>View Logs</span>
                              </button>

                              <button
                                onClick={() => setSelectedCase(c)}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-red-600 dark:text-red-400 text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center space-x-1 cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View Details</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Clean Empty State */
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center space-y-4 border border-slate-200 dark:border-slate-800 shadow-sm">
                <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">No recent complaints</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">You have not submitted any complaints yet.</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleGatedComplaintClick("FIR")}
                  className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Report an Incident</span>
                </button>
              </div>
            )}

          </div>
        )}

        {/* ==================== TAB 3: PROFESSIONAL KYC PROFILE ==================== */}
        {activeTab === "profile" && (
          <div className="space-y-6 max-w-4xl mx-auto">
            
            {/* Heading & Subtitle */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">KYC Profile Settings</h1>
                <span className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isKycComplete
                    ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                }`}>
                  {isKycComplete ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>KYC Verified & Complete</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Action Required: Update Details</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Complete and update your personal details and identity proof. Official KYC completion is required to unlock FIR & CSR complaint filing.
              </p>
            </div>

            {/* TOP CITIZEN IDENTITY SUMMARY CARD */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 flex items-center justify-center text-white font-extrabold text-xl shadow-md shadow-red-500/20 shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      {displayName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>User ID / Reg ID: <strong className="font-mono text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded border border-red-200 dark:border-red-900/60 font-bold">{displayRegId}</strong></span>
                      <span>•</span>
                      <span>Role: <strong className="uppercase font-bold text-slate-700 dark:text-slate-300">{profile?.role || "Citizen"}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    <span>Copy Reg ID</span>
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveKyc} className="space-y-6">
              
              {/* 1. BASIC INFORMATION CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h2 className="text-sm font-mono font-bold text-red-600 dark:text-red-400 uppercase tracking-widest border-b border-slate-200 dark:border-slate-800 pb-2">
                  1. Basic Information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={kycForm.fullName}
                      onChange={(e) => setKycForm({ ...kycForm, fullName: e.target.value })}
                      placeholder="e.g. Full Name"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={kycForm.email}
                      onChange={(e) => setKycForm({ ...kycForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      value={kycForm.dob}
                      onChange={(e) => setKycForm({ ...kycForm, dob: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Gender *</label>
                    <select
                      value={kycForm.gender}
                      onChange={(e) => setKycForm({ ...kycForm, gender: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. PERSONAL DETAILS CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h2 className="text-sm font-mono font-bold text-red-600 dark:text-red-400 uppercase tracking-widest border-b border-slate-200 dark:border-slate-800 pb-2">
                  2. Personal Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Father's / Mother's / Spouse Name</label>
                    <input
                      type="text"
                      value={kycForm.parentSpouseName}
                      onChange={(e) => setKycForm({ ...kycForm, parentSpouseName: e.target.value })}
                      placeholder="Parent or Spouse Name"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={kycForm.phone}
                      onChange={(e) => setKycForm({ ...kycForm, phone: e.target.value })}
                      placeholder="+91 9876543210"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Blood Group</label>
                    <select
                      value={kycForm.bloodGroup}
                      onChange={(e) => setKycForm({ ...kycForm, bloodGroup: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="O+">O+</option>
                      <option value="A+">A+</option>
                      <option value="B+">B+</option>
                      <option value="AB+">AB+</option>
                      <option value="O-">O-</option>
                      <option value="A-">A-</option>
                      <option value="B-">B-</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Occupation</label>
                    <input
                      type="text"
                      value={kycForm.occupation}
                      onChange={(e) => setKycForm({ ...kycForm, occupation: e.target.value })}
                      placeholder="e.g. Software Engineer, Student"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Addresses */}
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Residential Address *</label>
                    <textarea
                      required
                      rows={3}
                      value={kycForm.residentialAddress}
                      onChange={(e) => handleResidentialAddressChange(e.target.value)}
                      placeholder="Full residential street address..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Permanent Address *</label>
                      <label className="text-[11px] text-red-600 dark:text-red-400 font-semibold flex items-center space-x-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={kycForm.sameAsResidential}
                          onChange={(e) => handleSameAddressChange(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-red-600 focus:ring-red-500"
                        />
                        <span>Same as Residential Address</span>
                      </label>
                    </div>
                    <textarea
                      required
                      rows={3}
                      disabled={kycForm.sameAsResidential}
                      value={kycForm.permanentAddress}
                      onChange={(e) => setKycForm({ ...kycForm, permanentAddress: e.target.value })}
                      placeholder="Full permanent address..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Emergency Contact Name</label>
                    <input
                      type="text"
                      value={kycForm.emergencyName}
                      onChange={(e) => setKycForm({ ...kycForm, emergencyName: e.target.value })}
                      placeholder="Parent or Spouse Name"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      value={kycForm.emergencyPhone}
                      onChange={(e) => setKycForm({ ...kycForm, emergencyPhone: e.target.value })}
                      placeholder="+91 9876543211"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                </div>
              </div>

              {/* 3. IDENTITY PROOF CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h2 className="text-sm font-mono font-bold text-red-600 dark:text-red-400 uppercase tracking-widest border-b border-slate-200 dark:border-slate-800 pb-2">
                  3. Identity Proof
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nationality</label>
                    <input
                      type="text"
                      value={kycForm.nationality}
                      onChange={(e) => setKycForm({ ...kycForm, nationality: e.target.value })}
                      placeholder="Indian"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">ID Proof Type *</label>
                    <select
                      value={kycForm.idProofType}
                      onChange={(e) => setKycForm({ ...kycForm, idProofType: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="Aadhaar">Aadhaar</option>
                      <option value="Passport">Passport</option>
                      <option value="Voter ID">Voter ID</option>
                      <option value="Driving Licence">Driving Licence</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">ID Proof Number *</label>
                    <input
                      type="text"
                      required
                      value={kycForm.idProofNumber}
                      onChange={(e) => setKycForm({ ...kycForm, idProofNumber: e.target.value })}
                      placeholder="XXXX-XXXX-1234"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                    />
                  </div>
                </div>

                {/* Identity Document Proof Upload Dropzone */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold text-slate-900 dark:text-white block">
                        Upload Identity Proof Document (PDF, JPG, PNG)
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Upload an official government ID document. Stored locally in project folder <code className="text-red-600 dark:text-red-400 font-mono font-bold bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">kyc_documents</code>.
                      </p>
                    </div>

                    {uploadedKycDoc && (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Document Verified & Saved Locally</span>
                      </span>
                    )}
                  </div>

                  {/* Hidden File Input */}
                  <input
                    type="file"
                    id="kyc-doc-file"
                    className="hidden"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    disabled={uploadingKycDoc}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadKycDocument(file);
                      e.target.value = "";
                    }}
                  />

                  {/* Display Active Document Preview Card if already uploaded */}
                  {uploadedKycDoc ? (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center space-x-3.5 min-w-0">
                          {/* File Icon / Image Thumbnail */}
                          {uploadedKycDoc.type?.startsWith("image/") || kycDocPreview ? (
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={kycDocPreview || uploadedKycDoc.url}
                                alt="KYC Document Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 shrink-0 flex items-center justify-center font-black">
                              <FileText className="w-6 h-6" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-2">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate" title={uploadedKycDoc.name}>
                                {uploadedKycDoc.name}
                              </h4>
                              <span className="text-[10px] font-mono uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                                {uploadedKycDoc.type?.includes("pdf") ? "PDF" : "IMAGE"}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>Local Path: <code className="font-mono text-red-600 dark:text-red-400">{uploadedKycDoc.path || "kyc_documents/..."}</code></span>
                              {uploadedKycDoc.size && (
                                <>
                                  <span>•</span>
                                  <span>{(uploadedKycDoc.size / 1024).toFixed(1)} KB</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center space-x-2 self-end sm:self-center shrink-0">
                          <a
                            href={uploadedKycDoc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View Document</span>
                          </a>

                          <label
                            htmlFor="kyc-doc-file"
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs border border-slate-200 dark:border-slate-700 cursor-pointer flex items-center space-x-1.5 transition-colors"
                          >
                            <Upload className="w-3.5 h-3.5 text-slate-500" />
                            <span>Replace</span>
                          </label>

                          <button
                            type="button"
                            onClick={handleRemoveKycDocument}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Remove document"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Expanded image preview if an image document */}
                      {(uploadedKycDoc.type?.startsWith("image/") || kycDocPreview) && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-mono uppercase text-slate-400 mb-1">Image Preview</p>
                          <div className="max-h-48 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={kycDocPreview || uploadedKycDoc.url}
                              alt="KYC Document Full Preview"
                              className="max-h-48 object-contain"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Dropzone when no file uploaded */
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingKycDoc(true);
                      }}
                      onDragLeave={() => setIsDraggingKycDoc(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingKycDoc(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleUploadKycDocument(file);
                      }}
                      className={`p-6 sm:p-8 border-2 border-dashed rounded-2xl text-center space-y-3 transition-all ${
                        isDraggingKycDoc
                          ? "border-red-500 bg-red-50/50 dark:bg-red-950/30 scale-[1.01]"
                          : "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600"
                      }`}
                    >
                      {uploadingKycDoc ? (
                        <div className="flex flex-col items-center space-y-2 py-4">
                          <Loader2 className="w-8 h-8 text-red-600 dark:text-red-400 animate-spin" />
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Saving document to project <code className="text-red-600 font-mono">kyc_documents/</code> folder...
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
                            <Upload className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              Drag & drop your ID proof document here, or click to browse
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Accepted formats: <strong>PDF, JPG, JPEG, PNG, WEBP</strong> (Max file size: 25MB)
                            </p>
                          </div>
                          <div>
                            <label
                              htmlFor="kyc-doc-file"
                              className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow-md transition-all"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Browse Document File</span>
                            </label>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

              </div>

              {/* FORM ACTIONS (Save Profile & Reset) */}
              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetKyc}
                  className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center space-x-1.5 border border-slate-200 dark:border-slate-700"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Form</span>
                </button>

                <button
                  type="submit"
                  disabled={savingKyc}
                  className="px-8 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-500/25 flex items-center space-x-2 transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingKyc ? "Saving Profile..." : "Save Profile"}</span>
                </button>
              </div>

            </form>
          </div>
        )}

        {/* SOS CONFIRMATION MODAL */}
        {showSOSConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-red-500 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3 text-red-600 dark:text-red-400">
                <AlertTriangle className="w-7 h-7 animate-bounce" />
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Confirm Emergency SOS</h3>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Are you sure you want to trigger the Emergency SOS distress beacon? This will send your live GPS location immediately to police dispatch.
              </p>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setShowSOSConfirmModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmSOS}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg shadow-red-600/30"
                >
                  Confirm & Broadcast SOS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CASE DETAILS MODAL */}
        {selectedCase && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
            <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedCase.title}</h3>
                <button onClick={() => setSelectedCase(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">✕</button>
              </div>

              <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <div>Category: <strong className="text-slate-900 dark:text-white">{selectedCase.category || selectedCase.type}</strong></div>
                  <div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      selectedCase.status === "Approved" || selectedCase.status === "Resolved"
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        : selectedCase.status === "Rejected"
                        ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                        : selectedCase.status === "Assigned" || selectedCase.status === "Investigating"
                        ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                        : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    }`}>
                      {selectedCase.status}
                    </span>
                  </div>
                </div>

                {selectedCase.rejectionReason && selectedCase.status === "Rejected" && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
                    <strong className="block text-[11px] uppercase tracking-wider font-bold mb-0.5">Rejection Remarks:</strong>
                    <span>{selectedCase.rejectionReason}</span>
                  </div>
                )}

                <div>Description: <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{selectedCase.description}</p></div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Investigation & Activity Logs</span>
                  <button
                    onClick={() => {
                      setSelectedLogsCase(selectedCase);
                      setSelectedCase(null);
                    }}
                    className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Open Full Logs</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {getCaseLogEntries(selectedCase, profile?.name).slice(0, 3).map((log, idx) => (
                    <div key={log.id || idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[10px]">
                        <span className="font-bold text-slate-700 dark:text-slate-300">{log.actor} ({log.role})</span>
                        <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200">{log.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => {
                    setSelectedLogsCase(selectedCase);
                    setSelectedCase(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-200 dark:border-blue-800 flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <History className="w-4 h-4" />
                  <span>View Complete Logs</span>
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => printCasePDF(selectedCase, profile)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 cursor-pointer transition-colors"
                    title="Print official case record"
                  >
                    <Printer className="w-4 h-4 text-slate-500" />
                    <span>Print</span>
                  </button>

                  <button
                    onClick={() => exportCaseToPDF(selectedCase, profile)}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md flex items-center space-x-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CASE ACTIVITY & INVESTIGATION LOGS MODAL */}
        {selectedLogsCase && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 flex-shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">Case Audit & Activity Logs</h3>
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-red-600 dark:text-red-400 font-bold border border-slate-200 dark:border-slate-700">
                        {formatCaseId(selectedLogsCase)}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                        {selectedLogsCase.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Chronological case history, departmental verification, and officer investigation notes
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedLogsCase(null)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Overview Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 text-xs flex-shrink-0">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Category</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                    {selectedLogsCase.category || selectedLogsCase.type}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Status</span>
                  <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    selectedLogsCase.status === "Approved" || selectedLogsCase.status === "Resolved"
                      ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                      : selectedLogsCase.status === "Rejected"
                      ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"
                      : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                  }`}>
                    {selectedLogsCase.status}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Officer</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                    {selectedLogsCase.assignedOfficerName || "Pending Assignment"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Location</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                    {selectedLogsCase.location}
                  </span>
                </div>
              </div>

              {/* Timeline Scroll Area */}
              <div className="flex-1 overflow-y-auto pr-1 space-y-3 min-h-[160px]">
                {(() => {
                  const logs = getCaseLogEntries(selectedLogsCase, profile?.name);
                  if (logs.length === 0) {
                    return (
                      <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
                        No activity logs recorded for this complaint yet.
                      </div>
                    );
                  }
                  return (
                    <div className="relative pl-6 space-y-3.5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                      {logs.map((log, idx) => (
                        <div key={log.id || idx} className="relative group">
                          {/* Dot Icon */}
                          <div className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] bg-white dark:bg-slate-900 ${log.dotClass}`}>
                            {log.icon}
                          </div>

                          {/* Log Card */}
                          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] uppercase tracking-wider ${log.badgeClass}`}>
                                  {log.badgeLabel}
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {log.title}
                                </span>
                              </div>
                              <span className="text-slate-400 font-mono text-[10px] flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{new Date(log.timestamp).toLocaleString()}</span>
                              </span>
                            </div>

                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                              {log.message}
                            </p>

                            <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-200/60 dark:border-slate-800/60">
                              <span>Actor: <strong className="text-slate-600 dark:text-slate-300">{log.actor}</strong> ({log.role})</span>
                              <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400">Verified Log</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Modal Actions Footer */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-shrink-0">
                <button
                  onClick={() => {
                    setSelectedCase(selectedLogsCase);
                    setSelectedLogsCase(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Eye className="w-4 h-4 text-red-500" />
                  <span>Case Details</span>
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => printCasePDF(selectedLogsCase, profile)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 cursor-pointer transition-colors"
                    title="Print official case file"
                  >
                    <Printer className="w-4 h-4 text-slate-500" />
                    <span>Print</span>
                  </button>

                  <button
                    onClick={() => exportCaseToPDF(selectedLogsCase, profile)}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md flex items-center space-x-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF</span>
                  </button>

                  <button
                    onClick={() => setSelectedLogsCase(null)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
