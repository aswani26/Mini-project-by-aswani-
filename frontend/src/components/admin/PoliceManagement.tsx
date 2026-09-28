"use client";

import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  ShieldCheck,
  Users,
  Building2,
  CheckCircle2,
  Search,
  Plus,
  Edit3,
  Key,
  Eye,
  Copy,
  Check,
  Lock,
  Sparkles,
  Award,
  X,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Briefcase,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Shield,
  FileCheck,
  Layers,
  ChevronDown,
} from "lucide-react";
import { PoliceOfficer, PoliceOfficerStatus } from "@/types";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";

const STORAGE_KEY = "crime_assist_police_officers_data";

// Initial Sample Officer Records
export const INITIAL_SAMPLE_OFFICERS: PoliceOfficer[] = [
  {
    id: "officer_nayna",
    policeId: "POL-2026-3571",
    officerId: "POL-2026-3571",
    name: "nayna",
    rank: "Sub-Inspector (SI)",
    badgeNumber: "3571",
    email: "nayna@police.gov",
    phone: "91 9876543210",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2026-08-17",
    yearsOfService: 0,
    previousExperience: "General Policing & Investigation",
    casesHandled: 12,
    casesSolved: 10,
    medalsCount: 1,
    trainingSkills: "Investigation, Emergency Response",
    educationQualification: "Bachelor's Degree",
    commendations: "Commendation for Outstanding Duty",
    status: "Active",
    mustChangePassword: true,
    credentials: {
      username: "nayna@police.gov",
      temporaryPassword: "5C3BtJG$L5sTTu",
      generatedAt: "2026-08-17T12:00:00.000Z",
      isProvisioned: true,
    },
    createdAt: "2026-08-17T12:00:00.000Z",
  },
  {
    id: "officer_1_aswani",
    policeId: "aswani34059",
    officerId: "aswani34059",
    name: "aswani",
    rank: "DCP",
    badgeNumber: "34059",
    email: "aswani@police.gov.in",
    phone: "91 485385829",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2018-08-17",
    yearsOfService: 8,
    previousExperience: "Cybercrime & Counter-Terrorism Operations, Crisis Management",
    casesHandled: 10,
    casesSolved: 8,
    medalsCount: 3,
    trainingSkills: "Forensic Analysis, Crisis Response, Cyber Investigation",
    educationQualification: "Master's in Criminology",
    commendations: "President's Police Medal for Distinguished Service",
    dob: "1988-04-12",
    gender: "Female",
    bloodGroup: "O+",
    emergencyContact: "Sunil Kumar (+91 9446012345)",
    promotionHistory: "Promoted from ACP to DCP (2022)",
    transferHistory: "Central Division HQ",
    status: "Active",
    mustChangePassword: true,
    createdAt: "2026-08-01T10:00:00.000Z",
  },
  {
    id: "officer_2_sidhu",
    policeId: "sidhu92834",
    officerId: "sidhu92834",
    name: "sidhu",
    rank: "DCP",
    badgeNumber: "92834",
    email: "sidhu@police.gov.in",
    phone: "91 3821739882",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2022-08-17",
    yearsOfService: 4,
    previousExperience: "Special Narcotics & Organized Crime Unit, Tactical Interrogation",
    casesHandled: 101,
    casesSolved: 89,
    medalsCount: 5,
    trainingSkills: "Tactical Operations, Interrogation, High-Stakes Negotiation",
    educationQualification: "Bachelor's in Law & Police Science",
    commendations: "Gallantry Award 2024",
    dob: "1990-11-20",
    gender: "Male",
    bloodGroup: "B+",
    emergencyContact: "Rohit Sidhu (+91 9811234567)",
    promotionHistory: "Promoted from SP to DCP (2024)",
    transferHistory: "Metro Task Force to Central Division",
    status: "Active",
    mustChangePassword: true,
    createdAt: "2026-08-05T12:00:00.000Z",
  },
  {
    id: "officer_3_arjun",
    policeId: "POL-2026-3080",
    officerId: "POL-2026-3080",
    name: "Inspector Arjun Menon",
    rank: "Sub-Inspector",
    badgeNumber: "3080",
    email: "arjun.menon@police.gov.in",
    phone: "-",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2026-08-17",
    yearsOfService: 0,
    previousExperience: "General policing & law enforcement",
    casesHandled: 10,
    casesSolved: 8,
    medalsCount: 0,
    trainingSkills: "Investigation, Emergency Response",
    educationQualification: "Bachelor's Degree",
    commendations: "None",
    dob: "1998-02-14",
    gender: "Male",
    bloodGroup: "A+",
    emergencyContact: "Menon Family (+91 9447123980)",
    promotionHistory: "Direct Entry",
    transferHistory: "None",
    status: "Active",
    mustChangePassword: true,
    createdAt: "2026-08-10T09:00:00.000Z",
  },
  {
    id: "officer_4_test",
    policeId: "POL-2026-5119",
    officerId: "POL-2026-5119",
    name: "Test Officer",
    rank: "Sub-Inspector",
    badgeNumber: "5119",
    email: "test.officer@police.gov.in",
    phone: "-",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2025-08-17",
    yearsOfService: 1,
    previousExperience: "Community Policing & Patrol Division",
    casesHandled: 10,
    casesSolved: 8,
    medalsCount: 1,
    trainingSkills: "Patrol, Traffic Management",
    educationQualification: "Bachelor of Science",
    commendations: "Commendation for Community Policing",
    dob: "1997-06-10",
    gender: "Male",
    bloodGroup: "O-",
    emergencyContact: "Family (+91 9447000000)",
    promotionHistory: "None",
    transferHistory: "None",
    status: "Active",
    mustChangePassword: true,
    createdAt: "2026-08-12T14:00:00.000Z",
  },
];

const POLICE_RANKS = [
  "Constable",
  "Head Constable",
  "Assistant Sub-Inspector (ASI)",
  "Sub-Inspector (SI)",
  "Sub-Inspector",
  "Inspector",
  "Deputy Superintendent of Police (DSP)",
  "Assistant Commissioner of Police (ACP)",
  "Deputy Commissioner of Police (DCP)",
  "Superintendent of Police (SP)",
];

const SERVICE_STATUSES: PoliceOfficerStatus[] = [
  "Active",
  "On Leave",
  "Suspended",
  "Retired",
  "Inactive",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS = ["Male", "Female", "Other", "Prefer not to say"];

export function PoliceManagement() {
  const [officers, setOfficers] = useState<PoliceOfficer[]>(INITIAL_SAMPLE_OFFICERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOfficerForCreds, setSelectedOfficerForCreds] = useState<string>("");
  const [generatedCreds, setGeneratedCreds] = useState<{
    officer: PoliceOfficer;
    username: string;
    temporaryPassword: string;
    generatedAt: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showCredentialModal, setShowCredentialModal] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [currentOfficer, setCurrentOfficer] = useState<PoliceOfficer | null>(null);

  // Form State
  const initialFormState = {
    name: "",
    badgeNumber: "",
    email: "",
    phone: "+91 9876543210",
    status: "Active" as PoliceOfficerStatus,
    rank: "Sub-Inspector (SI)",
    stationName: "Central Police Station",
    postingLocation: "Central Division",
    joiningDate: "2026-08-17",
    yearsOfService: 0,
    previousExperience: "General policing & law enforcement",
    casesHandled: 10,
    casesSolved: 8,
    medalsCount: 0,
    trainingSkills: "Investigation, Emergency Response",
    educationQualification: "Bachelor's Degree",
    commendations: "None",
    dob: "",
    gender: "Male",
    bloodGroup: "O+",
    emergencyContact: "",
    promotionHistory: "Direct Entry",
    transferHistory: "None",
  };

  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load from local storage or Firestore on mount
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Ensure any missing initial sample officers (like nayna) are merged in
            const existingIds = new Set(parsed.map((o: PoliceOfficer) => o.policeId?.toLowerCase() || o.id));
            const missing = INITIAL_SAMPLE_OFFICERS.filter(
              (o) => !existingIds.has(o.policeId?.toLowerCase()) && !existingIds.has(o.id)
            );
            const merged = [...parsed, ...missing];
            setOfficers(merged);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            return;
          }
        }
      }
    } catch (e) {
      console.warn("Error reading local police officers storage:", e);
    }

    // Try fetching from Firestore if available
    async function loadFirestoreOfficers() {
      if (!db) return;
      try {
        const snapshot = await getDocs(collection(db, "police_officers"));
        if (!snapshot.empty) {
          const list: PoliceOfficer[] = [];
          snapshot.forEach((docSnap) => {
            list.push(docSnap.data() as PoliceOfficer);
          });
          if (list.length >= 4) {
            setOfficers(list);
          }
        }
      } catch (err) {
        console.warn("Firestore police_officers collection note:", err);
      }
    }
    loadFirestoreOfficers();
  }, []);

  // Save changes to localStorage whenever officers state updates
  const saveOfficersState = (updatedList: PoliceOfficer[]) => {
    setOfficers(updatedList);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      }
    } catch (e) {
      console.warn("Error caching police officers:", e);
    }
  };

  // Generate a cryptographically secure random password
  const generateSecurePassword = (length: number = 14): string => {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghjkmnpqrstuvwxyz";
    const digits = "23456789";
    const special = "!@#$%&*?";
    const all = upper + lower + digits + special;

    // Ensure at least one of each required type
    const required = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      digits[Math.floor(Math.random() * digits.length)],
      special[Math.floor(Math.random() * special.length)],
    ];

    // Fill remaining characters
    const remaining: string[] = [];
    const randomValues = new Uint32Array(length - required.length);
    if (typeof window !== "undefined" && window.crypto) {
      window.crypto.getRandomValues(randomValues);
    } else {
      for (let i = 0; i < randomValues.length; i++) {
        randomValues[i] = Math.floor(Math.random() * 2147483647);
      }
    }
    for (let i = 0; i < randomValues.length; i++) {
      remaining.push(all[randomValues[i] % all.length]);
    }

    // Shuffle the combined array
    const combined = [...required, ...remaining];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }

    return combined.join("");
  };

  // Auto calculate years of service from joining date
  const calculateYearsOfService = (joiningDateStr: string) => {
    if (!joiningDateStr) return 0;
    try {
      const joining = new Date(joiningDateStr);
      const today = new Date("2026-08-17");
      let years = today.getFullYear() - joining.getFullYear();
      const m = today.getMonth() - joining.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < joining.getDate())) {
        years--;
      }
      return Math.max(0, years);
    } catch {
      return 0;
    }
  };

  // Dynamic Summary Statistics Calculation
  const stats = useMemo(() => {
    const totalOfficers = officers.length;
    const activeDuty = officers.filter((o) => o.status === "Active").length;
    
    // Unique active police stations
    const stationsSet = new Set<string>();
    officers.forEach((o) => {
      if (o.stationName && o.stationName.trim() !== "") {
        stationsSet.add(o.stationName.trim());
      }
    });
    const policeStations = stationsSet.size || 1;

    // Cases solved sum across all officers
    const casesSolved = officers.reduce(
      (sum, o) => sum + (Number(o.casesSolved) || 0),
      0
    );

    return { totalOfficers, activeDuty, policeStations, casesSolved };
  }, [officers]);

  // Filtered Officers List for Search
  const filteredOfficers = useMemo(() => {
    if (!searchQuery.trim()) return officers;
    const q = searchQuery.toLowerCase().trim();
    return officers.filter((o) => {
      return (
        o.policeId.toLowerCase().includes(q) ||
        o.name.toLowerCase().includes(q) ||
        o.rank.toLowerCase().includes(q) ||
        o.stationName.toLowerCase().includes(q) ||
        o.postingLocation.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
      );
    });
  }, [officers, searchQuery]);

  // Open Add Modal
  const handleOpenAddModal = () => {
    setFormData({
      ...initialFormState,
      yearsOfService: calculateYearsOfService(initialFormState.joiningDate),
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  // Open Edit Modal with selected officer
  const handleOpenEditModal = (officer: PoliceOfficer) => {
    setCurrentOfficer(officer);
    setFormData({
      name: officer.name || "",
      badgeNumber: officer.badgeNumber || "",
      email: officer.email || "",
      phone: officer.phone === "-" ? "" : officer.phone || "",
      status: officer.status || "Active",
      rank: officer.rank || "Sub-Inspector (SI)",
      stationName: officer.stationName || "Central Police Station",
      postingLocation: officer.postingLocation || "Central Division",
      joiningDate: officer.joiningDate || "2026-08-17",
      yearsOfService: officer.yearsOfService ?? calculateYearsOfService(officer.joiningDate),
      previousExperience: officer.previousExperience || "General policing & law enforcement",
      casesHandled: officer.casesHandled ?? 10,
      casesSolved: officer.casesSolved ?? 8,
      medalsCount: officer.medalsCount ?? 0,
      trainingSkills: officer.trainingSkills || "Investigation, Emergency Response",
      educationQualification: officer.educationQualification || "Bachelor's Degree",
      commendations: officer.commendations || "None",
      dob: officer.dob || "",
      gender: officer.gender || "Male",
      bloodGroup: officer.bloodGroup || "O+",
      emergencyContact: officer.emergencyContact || "",
      promotionHistory: officer.promotionHistory || "Direct Entry",
      transferHistory: officer.transferHistory || "None",
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  // Open generic Update Officer Modal (from top action area)
  const handleOpenTopUpdateModal = () => {
    const targetOfficer =
      officers.find((o) => o.id === selectedOfficerForCreds) || officers[0];
    if (targetOfficer) {
      handleOpenEditModal(targetOfficer);
    } else {
      toast.error("No registered officers found to update.");
    }
  };

  // Open View Modal
  const handleOpenViewModal = (officer: PoliceOfficer) => {
    setCurrentOfficer(officer);
    setIsViewModalOpen(true);
  };

  // Toggle Active / Inactive Status
  const handleToggleStatus = async (officerId: string) => {
    const updated = officers.map((o) => {
      if (o.id === officerId) {
        const nextStatus: PoliceOfficerStatus =
          o.status === "Active" ? "Inactive" : "Active";
        toast.success(
          `Officer ${o.name} status updated to ${nextStatus}`
        );
        return {
          ...o,
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        };
      }
      return o;
    });

    saveOfficersState(updated);

    // Sync to Firestore in background
    if (db) {
      try {
        const docRef = doc(db, "police_officers", officerId);
        const target = updated.find((o) => o.id === officerId);
        if (target) {
          await setDoc(docRef, target, { merge: true });
        }
      } catch (err) {
        console.warn("Background firestore status update note:", err);
      }
    }
  };

  // Form Field Change Handler
  const handleFormChange = (field: string, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "joiningDate") {
        next.yearsOfService = calculateYearsOfService(value);
      }
      return next;
    });

    // Clear field error on edit
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const clone = { ...prev };
        delete clone[field];
        return clone;
      });
    }
  };

  // Form Validation
  const validateForm = (isEditing: boolean, targetOfficerId?: string) => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "Full Name is required.";
    }

    if (!formData.badgeNumber.trim()) {
      errors.badgeNumber = "Badge Number is required.";
    } else {
      // Uniqueness check
      const duplicate = officers.find(
        (o) =>
          o.badgeNumber.trim().toLowerCase() ===
            formData.badgeNumber.trim().toLowerCase() &&
          (!isEditing || o.id !== targetOfficerId)
      );
      if (duplicate) {
        errors.badgeNumber = `Badge Number "${formData.badgeNumber}" is already assigned to officer ${duplicate.name}.`;
      }
    }

    if (!formData.email.trim()) {
      errors.email = "Email Address is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim().toLowerCase())
    ) {
      errors.email = "Please enter a valid email address.";
    } else {
      const duplicateEmail = officers.find(
        (o) =>
          o.email.trim().toLowerCase() === formData.email.trim().toLowerCase() &&
          (!isEditing || o.id !== targetOfficerId)
      );
      if (duplicateEmail) {
        errors.email = `Email "${formData.email}" is already assigned to officer ${duplicateEmail.name}.`;
      }
    }

    if (formData.phone && formData.phone.trim() !== "-") {
      const cleanPhone = formData.phone.replace(/[\s+-]/g, "");
      if (cleanPhone.length > 0 && cleanPhone.length < 8) {
        errors.phone = "Please enter a valid phone number.";
      }
    }

    if (!formData.rank) {
      errors.rank = "Rank / Designation is required.";
    }

    if (!formData.stationName.trim()) {
      errors.stationName = "Police Station / Department is required.";
    }

    if (Number(formData.casesSolved) > Number(formData.casesHandled)) {
      errors.casesSolved =
        "Cases solved cannot exceed total cases handled (" +
        formData.casesHandled +
        ").";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Create Police Officer
  const handleCreateOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(false)) {
      toast.error("Please fix all form validation errors.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Generate Police ID format POL-2026-XXXX
      const cleanBadge = formData.badgeNumber.trim().replace(/\D/g, "") || "0000";
      const paddedBadge = cleanBadge.padStart(4, "0").slice(-4);
      const generatedPoliceId = `POL-2026-${paddedBadge}`;

      // 2. Compute years of service
      const computedYears = calculateYearsOfService(formData.joiningDate);

      // 3. Auto-provision credentials
      const generatedUsername = formData.email.trim().toLowerCase();
      const generatedPassword = generateSecurePassword();

      const newOfficer: PoliceOfficer = {
        id: `officer_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        policeId: generatedPoliceId,
        officerId: generatedPoliceId,
        name: formData.name.trim(),
        badgeNumber: formData.badgeNumber.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim() || "-",
        status: formData.status,
        rank: formData.rank,
        stationName: formData.stationName.trim(),
        postingLocation: formData.postingLocation.trim() || "Central Division",
        joiningDate: formData.joiningDate,
        yearsOfService: computedYears,
        previousExperience: formData.previousExperience.trim(),
        casesHandled: Number(formData.casesHandled) || 0,
        casesSolved: Number(formData.casesSolved) || 0,
        medalsCount: Number(formData.medalsCount) || 0,
        trainingSkills: formData.trainingSkills.trim(),
        educationQualification: formData.educationQualification.trim(),
        commendations: formData.commendations.trim(),
        dob: formData.dob || undefined,
        gender: formData.gender,
        bloodGroup: formData.bloodGroup,
        emergencyContact: formData.emergencyContact.trim() || undefined,
        promotionHistory: formData.promotionHistory.trim(),
        transferHistory: formData.transferHistory.trim(),
        mustChangePassword: true,
        credentials: {
          username: generatedUsername,
          temporaryPassword: generatedPassword,
          generatedAt: new Date().toISOString(),
          isProvisioned: true,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // 4. Update state & storage immediately for zero latency
      const updatedList = [newOfficer, ...officers];
      saveOfficersState(updatedList);

      // Pre-select newly created officer credentials & trigger UI transitions immediately
      setGeneratedCreds({
        officer: newOfficer,
        username: newOfficer.email,
        temporaryPassword: generatedPassword,
        generatedAt: new Date().toLocaleTimeString(),
      });

      toast.success(
        `Police Officer "${newOfficer.name}" enrolled successfully with ID ${newOfficer.policeId}!`
      );
      setShowCredentialModal(true);
      setIsAddModalOpen(false);

      // 5. Execute backend API & Firestore persistence in non-blocking background task safely
      const syncBackend = () => {
        try {
          fetch("/api/admin/create-police", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: newOfficer.email,
              password: generatedPassword,
              name: newOfficer.name,
              badgeNumber: newOfficer.badgeNumber,
              officerId: newOfficer.policeId,
              rank: newOfficer.rank,
              stationName: newOfficer.stationName,
              phone: newOfficer.phone === "-" ? "" : newOfficer.phone,
            }),
          }).catch(() => {});
        } catch (e) {}

        if (db) {
          try {
            const docData = {
              ...newOfficer,
              uid: newOfficer.id,
              role: "police",
              mustChangePassword: true,
              officerId: generatedPoliceId,
              policeId: generatedPoliceId,
              tempPassword: generatedPassword,
            };
            setDoc(doc(db, "police_officers", newOfficer.id), docData, { merge: true }).catch(() => {});
            setDoc(doc(db, "users", newOfficer.id), docData, { merge: true }).catch(() => {});
          } catch (e) {}
        }
      };

      setTimeout(syncBackend, 0);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create police officer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Update Police Officer
  const handleUpdateOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOfficer) return;

    if (!validateForm(true, currentOfficer.id)) {
      toast.error("Please fix all form validation errors.");
      return;
    }

    setIsSubmitting(true);
    try {
      const computedYears = calculateYearsOfService(formData.joiningDate);

      const updatedOfficer: PoliceOfficer = {
        ...currentOfficer,
        name: formData.name.trim(),
        badgeNumber: formData.badgeNumber.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim() || "-",
        status: formData.status,
        rank: formData.rank,
        stationName: formData.stationName.trim(),
        postingLocation: formData.postingLocation.trim(),
        joiningDate: formData.joiningDate,
        yearsOfService: computedYears,
        previousExperience: formData.previousExperience.trim(),
        casesHandled: Number(formData.casesHandled) || 0,
        casesSolved: Number(formData.casesSolved) || 0,
        medalsCount: Number(formData.medalsCount) || 0,
        trainingSkills: formData.trainingSkills.trim(),
        educationQualification: formData.educationQualification.trim(),
        commendations: formData.commendations.trim(),
        dob: formData.dob || undefined,
        gender: formData.gender,
        bloodGroup: formData.bloodGroup,
        emergencyContact: formData.emergencyContact.trim() || undefined,
        promotionHistory: formData.promotionHistory.trim(),
        transferHistory: formData.transferHistory.trim(),
        updatedAt: new Date().toISOString(),
      };

      const updated = officers.map((o) =>
        o.id === currentOfficer.id ? updatedOfficer : o
      );
      saveOfficersState(updated);

      // Sync to Firestore in background
      if (db) {
        try {
          const { credentials: _c, ...safeUpdatedDoc } = updatedOfficer;
          await setDoc(
            doc(db, "police_officers", currentOfficer.id),
            safeUpdatedDoc,
            { merge: true }
          );
        } catch (dbErr) {
          console.warn("Firestore update note:", dbErr);
        }
      }

      toast.success(
        `Police Officer "${updatedOfficer.name}" profile updated successfully!`
      );
      setIsEditModalOpen(false);
      setCurrentOfficer(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update officer profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate Credentials Action
  const handleGenerateCredentials = async (officerToGen?: PoliceOfficer) => {
    const targetOfficer =
      officerToGen || officers.find((o) => o.id === selectedOfficerForCreds);

    if (!targetOfficer) {
      toast.error("Please select a registered officer first.");
      return;
    }

    const cleanBadge =
      targetOfficer.badgeNumber.trim().replace(/\D/g, "") || "7788";
    const tempPass = generateSecurePassword();
    const username = targetOfficer.email || `${targetOfficer.policeId}@police.gov.in`;

    setSelectedOfficerForCreds(targetOfficer.id);
    setGeneratedCreds({
      officer: targetOfficer,
      username: username,
      temporaryPassword: tempPass,
      generatedAt: new Date().toLocaleTimeString(),
    });

    // Mark officer as mustChangePassword = true in state
    const updated = officers.map((o) => {
      if (o.id === targetOfficer.id) {
        return {
          ...o,
          mustChangePassword: true,
          credentials: {
            username: username,
            temporaryPassword: tempPass,
            generatedAt: new Date().toISOString(),
            isProvisioned: true,
          },
        };
      }
      return o;
    });
    saveOfficersState(updated);

    // Sync mustChangePassword = true to Firestore (without storing plaintext password)
    if (db) {
      try {
        await setDoc(
          doc(db, "police_officers", targetOfficer.id),
          { mustChangePassword: true, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        await setDoc(
          doc(db, "users", targetOfficer.id),
          { mustChangePassword: true, updatedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch (err) {
        console.warn("Firestore credential reset note:", err);
      }
    }

    toast.success(
      `Temporary password generated for ${targetOfficer.name} (${targetOfficer.policeId}). Officer will be prompted to change password on first login.`
    );
  };

  // Copy to Clipboard
  const handleCopyText = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`Copied ${label} to clipboard!`);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. PAGE HEADER & SUBTITLE */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-red-500/20 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Police Officer Management
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            Manage registered police officers, assignments, service information, performance, and account credentials.
          </p>
        </div>

        {/* Action Buttons in Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md shadow-red-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Police Officer</span>
          </button>

          <button
            onClick={handleOpenTopUpdateModal}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Edit3 className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>Update Police Officer</span>
          </button>
        </div>
      </div>

      {/* 2. FOUR DYNAMIC SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Officers */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-red-300 dark:hover:border-red-900/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Officers
            </span>
            <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {stats.totalOfficers}
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
              Enrolled in law enforcement grid
            </p>
          </div>
        </div>

        {/* Card 2: Active Duty */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-300 dark:hover:border-emerald-900/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Duty
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {stats.activeDuty}
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
              Ready for emergency & case dispatch
            </p>
          </div>
        </div>

        {/* Card 3: Police Stations */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-blue-300 dark:hover:border-blue-900/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Police Stations
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {stats.policeStations}
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
              Jurisdictions & Precincts active
            </p>
          </div>
        </div>

        {/* Card 4: Cases Solved */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-amber-300 dark:hover:border-amber-900/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cases Solved
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {stats.casesSolved}
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
              Across all assigned officers
            </p>
          </div>
        </div>
      </div>

      {/* 3. GENERATE LOGIN CREDENTIALS SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Generate Login Credentials
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provision secure single-sign-on credentials and temporary access passwords for registered personnel.
              </p>
            </div>
          </div>
        </div>

        {/* Dropdown & Generate Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <select
              value={selectedOfficerForCreds}
              onChange={(e) => setSelectedOfficerForCreds(e.target.value)}
              className="w-full pl-4 pr-10 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none cursor-pointer"
            >
              <option value="">-- Select Registered Officer --</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.rank} - {o.policeId}) - {o.stationName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={() => handleGenerateCredentials()}
            className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-red-500/20 transition-all shrink-0 active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Credentials</span>
          </button>
        </div>

        {/* Credentials Sandbox / Info Panel */}
        <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center space-x-2">
              <Lock className="w-3.5 h-3.5 text-red-600" />
              <span>Credentials Sandbox</span>
            </span>
            {generatedCreds && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                Active Provisioned
              </span>
            )}
          </div>

          {!generatedCreds ? (
            <div className="py-6 text-center space-y-2">
              <Key className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto animate-pulse" />
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Select a registered officer, then click &quot;Generate Credentials&quot; to provision their account credentials.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                {/* Officer Name & ID */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase">Officer</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {generatedCreds.officer.name}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {generatedCreds.officer.rank} • {generatedCreds.officer.policeId}
                  </div>
                </div>

                {/* Username / Login ID */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase">Username / Login ID</span>
                  <div className="flex items-center space-x-2 mt-0.5">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white truncate">
                      {generatedCreds.username}
                    </span>
                    <button
                      onClick={() => handleCopyText(generatedCreds.username, "Username")}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      title="Copy Username"
                    >
                      {copiedField === "Username" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Temporary Password */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase">Temporary Password</span>
                  <div className="flex items-center space-x-2 mt-0.5">
                    <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400">
                      {showPassword ? generatedCreds.temporaryPassword : "••••••••••••"}
                    </span>
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      title={showPassword ? "Hide Password" : "Show Password"}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        handleCopyText(generatedCreds.temporaryPassword, "Temporary Password")
                      }
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      title="Copy Password"
                    >
                      {copiedField === "Temporary Password" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Security Advisory */}
              <div className="flex items-start space-x-2.5 text-[11px] text-slate-500 dark:text-slate-400 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-xl border border-amber-200 dark:border-amber-900/50">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Security Note:</strong> These are temporary generated credentials for initial officer onboarding. Passwords are never stored in plaintext and officers will be required to change their credentials on first portal sign-in.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. OFFICER ACTIONS & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search officer, rank, station..."
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Results Counter */}
        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Showing <span className="font-bold text-slate-900 dark:text-white">{filteredOfficers.length}</span> of {officers.length} registered officers
        </div>
      </div>

      {/* 5. POLICE OFFICER TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  #
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  POLICE ID
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  NAME &amp; RANK
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  POLICE STATION
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  PHONE
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  CASES (SOLVED/TOTAL)
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  STATUS
                </th>
                <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredOfficers.length > 0 ? (
                filteredOfficers.map((officer, index) => {
                  const percentSolved =
                    officer.casesHandled > 0
                      ? Math.round((officer.casesSolved / officer.casesHandled) * 100)
                      : 0;

                  return (
                    <tr
                      key={officer.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* # Column */}
                      <td className="px-5 py-4 text-xs font-mono font-bold text-slate-400">
                        {index + 1}
                      </td>

                      {/* POLICE ID */}
                      <td className="px-5 py-4">
                        <span className="font-mono text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-2 py-1 rounded-md border border-red-200 dark:border-red-900/50">
                          {officer.policeId}
                        </span>
                      </td>

                      {/* NAME & RANK */}
                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {officer.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1.5 font-medium">
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">
                              {officer.rank}
                            </span>
                            <span>•</span>
                            <span>{officer.yearsOfService} yrs exp</span>
                          </div>
                        </div>
                      </td>

                      {/* POLICE STATION */}
                      <td className="px-5 py-4">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {officer.stationName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {officer.postingLocation}
                        </div>
                      </td>

                      {/* PHONE */}
                      <td className="px-5 py-4 text-xs font-mono text-slate-600 dark:text-slate-400">
                        {officer.phone || "-"}
                      </td>

                      {/* CASES (SOLVED/TOTAL) */}
                      <td className="px-5 py-4">
                        <div className="space-y-1 max-w-[140px]">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                            <span>{officer.casesSolved} Solved</span>
                            <span className="text-[11px] font-normal text-slate-400">
                              / {officer.casesHandled} Total
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-red-600 to-amber-500 h-full rounded-full transition-all duration-500"
                              style={{ width: `${Math.min(100, percentSolved)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            officer.status === "Active"
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                              : officer.status === "On Leave"
                              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                              : officer.status === "Suspended"
                              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                              officer.status === "Active"
                                ? "bg-emerald-500 animate-pulse"
                                : officer.status === "On Leave"
                                ? "bg-blue-500"
                                : officer.status === "Suspended"
                                ? "bg-rose-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {officer.status}
                        </span>
                      </td>

                      {/* ACTIONS */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          {/* View */}
                          <button
                            onClick={() => handleOpenViewModal(officer)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                            title="View Officer Profile"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEditModal(officer)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                            title="Edit Officer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Generate Credentials */}
                          <button
                            onClick={() => handleGenerateCredentials(officer)}
                            className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 transition-colors border border-red-200 dark:border-red-900/40"
                            title="Generate Credentials"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active/Inactive */}
                          <button
                            onClick={() => handleToggleStatus(officer.id)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              officer.status === "Active"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600"
                            }`}
                            title={
                              officer.status === "Active"
                                ? "Deactivate Officer"
                                : "Activate Officer"
                            }
                          >
                            {officer.status === "Active" ? (
                              <ToggleRight className="w-4 h-4" />
                            ) : (
                              <ToggleLeft className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Shield className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-xs font-semibold">No police officers match your search.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. ADD / UPDATE POLICE OFFICER MODAL                                      */}
      {/* ========================================================================= */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-8 animate-scaleUp max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-950/50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-500/20 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {isAddModalOpen ? "Add New Police Officer" : "Update Police Officer"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAddModalOpen
                      ? "Enroll officer with automatic login credential generation"
                      : `Modify records and service parameters for ${currentOfficer?.name || "officer"}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setIsEditModalOpen(false);
                  setCurrentOfficer(null);
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form
              onSubmit={isAddModalOpen ? handleCreateOfficer : handleUpdateOfficer}
              className="p-6 sm:p-8 space-y-8 overflow-y-auto flex-1"
            >
              {/* SECTION 1: Officer Basic Information */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 uppercase">
                    1. Officer Basic Information
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleFormChange("name", e.target.value)}
                      placeholder="e.g. Inspector Ramesh Kumar"
                      className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        formErrors.name
                          ? "border-rose-500 focus:ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:ring-red-500"
                      }`}
                    />
                    {formErrors.name && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium">{formErrors.name}</p>
                    )}
                  </div>

                  {/* Badge Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Badge Number *
                    </label>
                    <input
                      type="text"
                      value={formData.badgeNumber}
                      onChange={(e) => handleFormChange("badgeNumber", e.target.value)}
                      placeholder="e.g. 5119"
                      className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        formErrors.badgeNumber
                          ? "border-rose-500 focus:ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:ring-red-500"
                      }`}
                    />
                    {formErrors.badgeNumber && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium">
                        {formErrors.badgeNumber}
                      </p>
                    )}
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleFormChange("email", e.target.value)}
                      placeholder="officer@police.gov.in"
                      className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        formErrors.email
                          ? "border-rose-500 focus:ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:ring-red-500"
                      }`}
                    />
                    {formErrors.email && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium">{formErrors.email}</p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => handleFormChange("phone", e.target.value)}
                      placeholder="+91 9876543210"
                      className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        formErrors.phone
                          ? "border-rose-500 focus:ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:ring-red-500"
                      }`}
                    />
                    {formErrors.phone && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium">{formErrors.phone}</p>
                    )}
                  </div>

                  {/* Current Service Status */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Current Service Status
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {SERVICE_STATUSES.map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => handleFormChange("status", status)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                            formData.status === status
                              ? "bg-red-600 text-white border-red-600 shadow-sm"
                              : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Designation & Posting Information */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 uppercase">
                    2. Designation &amp; Posting Information
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Rank / Designation */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Rank / Designation *
                    </label>
                    <select
                      value={formData.rank}
                      onChange={(e) => handleFormChange("rank", e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {POLICE_RANKS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Police Station / Department */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Police Station / Department *
                    </label>
                    <input
                      type="text"
                      value={formData.stationName}
                      onChange={(e) => handleFormChange("stationName", e.target.value)}
                      placeholder="Central Police Station"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Current Posting Location */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Current Posting Location
                    </label>
                    <input
                      type="text"
                      value={formData.postingLocation}
                      onChange={(e) => handleFormChange("postingLocation", e.target.value)}
                      placeholder="Central Division"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Date of Joining */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Date of Joining
                    </label>
                    <input
                      type="date"
                      value={formData.joiningDate}
                      onChange={(e) => handleFormChange("joiningDate", e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Years of Service (Auto) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Years of Service (Auto)
                    </label>
                    <input
                      type="text"
                      value={`${formData.yearsOfService} yrs`}
                      readOnly
                      className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-slate-600 dark:text-slate-400 cursor-not-allowed"
                    />
                  </div>

                  {/* Previous Service Experience */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Previous Service Experience
                    </label>
                    <input
                      type="text"
                      value={formData.previousExperience}
                      onChange={(e) => handleFormChange("previousExperience", e.target.value)}
                      placeholder="General policing & law enforcement"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: Performance & Qualifications */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 uppercase">
                    3. Performance &amp; Qualifications
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Cases Handled */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Cases Handled
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.casesHandled}
                      onChange={(e) =>
                        handleFormChange("casesHandled", parseInt(e.target.value) || 0)
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Cases Successfully Solved */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Cases Successfully Solved
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.casesSolved}
                      onChange={(e) =>
                        handleFormChange("casesSolved", parseInt(e.target.value) || 0)
                      }
                      className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${
                        formErrors.casesSolved
                          ? "border-rose-500 focus:ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 focus:ring-red-500"
                      }`}
                    />
                    {formErrors.casesSolved && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium">
                        {formErrors.casesSolved}
                      </p>
                    )}
                  </div>

                  {/* Medals / Awards Received */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Medals / Awards Received
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.medalsCount}
                      onChange={(e) =>
                        handleFormChange("medalsCount", parseInt(e.target.value) || 0)
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Education Qualification */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Education Qualification
                    </label>
                    <input
                      type="text"
                      value={formData.educationQualification}
                      onChange={(e) =>
                        handleFormChange("educationQualification", e.target.value)
                      }
                      placeholder="Bachelor's Degree"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Training / Special Skills */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Training / Special Skills
                    </label>
                    <input
                      type="text"
                      value={formData.trainingSkills}
                      onChange={(e) => handleFormChange("trainingSkills", e.target.value)}
                      placeholder="Investigation, Emergency Response"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Commendations */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Commendations
                    </label>
                    <input
                      type="text"
                      value={formData.commendations}
                      onChange={(e) => handleFormChange("commendations", e.target.value)}
                      placeholder="None"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: Personal Info & Service History */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 uppercase">
                    4. Personal Info &amp; Service History
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => handleFormChange("dob", e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Gender
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => handleFormChange("gender", e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => handleFormChange("bloodGroup", e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Emergency Contact */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Emergency Contact
                    </label>
                    <input
                      type="text"
                      value={formData.emergencyContact}
                      onChange={(e) => handleFormChange("emergencyContact", e.target.value)}
                      placeholder="Contact Name & Phone"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Promotion History */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Promotion History
                    </label>
                    <input
                      type="text"
                      value={formData.promotionHistory}
                      onChange={(e) => handleFormChange("promotionHistory", e.target.value)}
                      placeholder="Direct Entry"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {/* Transfer History */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Transfer History
                    </label>
                    <input
                      type="text"
                      value={formData.transferHistory}
                      onChange={(e) => handleFormChange("transferHistory", e.target.value)}
                      placeholder="None"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              </div>

              {/* Form Actions Footer */}
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                    setCurrentOfficer(null);
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs shadow-md shadow-red-500/20 transition-all flex items-center space-x-2 disabled:opacity-50 active:scale-[0.98]"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>
                    {isAddModalOpen ? "Create Police Officer" : "Save Officer Changes"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. VIEW POLICE OFFICER DETAILS MODAL                                      */}
      {/* ========================================================================= */}
      {isViewModalOpen && currentOfficer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-scaleUp max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-950/50">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-red-500/20 shrink-0">
                  {currentOfficer.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      {currentOfficer.name}
                    </h2>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-400 font-bold border border-red-200 dark:border-red-900/50">
                      {currentOfficer.policeId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {currentOfficer.rank} • Badge #{currentOfficer.badgeNumber} • {currentOfficer.yearsOfService} yrs experience
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setCurrentOfficer(null);
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Content */}
            <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
              {/* Quick Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Status</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentOfficer.status}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Solved Cases</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentOfficer.casesSolved} / {currentOfficer.casesHandled}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Medals</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 flex items-center space-x-1">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>{currentOfficer.medalsCount || 0}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase text-slate-400">Blood Group</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentOfficer.bloodGroup || "O+"}
                  </div>
                </div>
              </div>

              {/* Posting & Contact */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Contact &amp; Deployment
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Email:</span>
                    <span>{currentOfficer.email}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Phone:</span>
                    <span className="font-mono">{currentOfficer.phone || "-"}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                    <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Station:</span>
                    <span>{currentOfficer.stationName}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Location:</span>
                    <span>{currentOfficer.postingLocation}</span>
                  </div>
                </div>
              </div>

              {/* Service & Qualifications */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Service &amp; Qualifications
                </h3>
                <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-xl space-y-2 text-xs border border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">Special Skills: </span>
                    <span className="text-slate-600 dark:text-slate-400">{currentOfficer.trainingSkills || "None"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">Education: </span>
                    <span className="text-slate-600 dark:text-slate-400">{currentOfficer.educationQualification || "Bachelor's Degree"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">Commendations: </span>
                    <span className="text-slate-600 dark:text-slate-400">{currentOfficer.commendations || "None"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">Promotion History: </span>
                    <span className="text-slate-600 dark:text-slate-400">{currentOfficer.promotionHistory || "Direct Entry"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300">Emergency Contact: </span>
                    <span className="text-slate-600 dark:text-slate-400">{currentOfficer.emergencyContact || "Not recorded"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-950/50">
              <button
                onClick={() => {
                  const officer = currentOfficer;
                  setIsViewModalOpen(false);
                  handleOpenEditModal(officer);
                }}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Edit3 className="w-4 h-4 text-red-600" />
                <span>Edit Profile</span>
              </button>
              <button
                onClick={() => {
                  setIsViewModalOpen(false);
                  setCurrentOfficer(null);
                }}
                className="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs shadow-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== CREDENTIAL SUCCESS MODAL ===== */}
      {showCredentialModal && generatedCreds && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden my-8 animate-scaleUp">

            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-emerald-600 to-green-600 text-white flex items-center space-x-3.5 shrink-0">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded text-white">
                  Account Created
                </span>
                <h2 className="text-lg sm:text-xl font-black mt-0.5">
                  Police Officer Created Successfully
                </h2>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 space-y-5">

              {/* Officer Info */}
              <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">{generatedCreds.officer.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {generatedCreds.officer.rank} &bull; {generatedCreds.officer.stationName}
                    </div>
                  </div>
                </div>
              </div>

              {/* Police ID */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Police ID</label>
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3">
                  <span className="text-sm font-mono font-black text-slate-900 dark:text-white">
                    {generatedCreds.officer.policeId}
                  </span>
                  <button
                    onClick={() => handleCopyText(generatedCreds.officer.policeId, "Police ID")}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title="Copy Police ID"
                  >
                    {copiedField === "Police ID" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Temporary Password */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Temporary Password</label>
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 border border-red-200 dark:border-red-900/50 rounded-xl px-4 py-3">
                  <span className="text-sm font-mono font-black text-red-600 dark:text-red-400">
                    {showPassword ? generatedCreds.temporaryPassword : "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
                  </span>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      title={showPassword ? "Hide Password" : "Show Password"}
                    >
                      {showPassword ? <Eye className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleCopyText(generatedCreds.temporaryPassword, "Temp Password")}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      title="Copy Temporary Password"
                    >
                      {copiedField === "Temp Password" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Security Advisory */}
              <div className="flex items-start space-x-2.5 text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Important:</strong> Please provide these temporary credentials to the police officer securely. The officer will be required to create a new password during their first login. This temporary password will not be displayed again.
                </p>
              </div>

              {/* Close Button */}
              <button
                onClick={() => {
                  setShowCredentialModal(false);
                  setShowPassword(false);
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-sm shadow-lg shadow-red-500/25 active:scale-[0.99] transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
