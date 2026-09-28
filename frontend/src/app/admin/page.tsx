"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  Users as UsersIcon,
  FileText,
  LogOut,
  Download,
  Printer,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Loader2,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  ArrowUpRight,
  UserPlus,
  Eye,
  BadgeCheck,
  Activity,
  FileCheck2,
  HelpCircle,
  FileSpreadsheet,
  X,
  User,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Check,
  RotateCcw,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PoliceManagement, INITIAL_SAMPLE_OFFICERS } from "@/components/admin/PoliceManagement";
import { EvidenceViewer } from "@/components/admin/EvidenceViewer";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, Complaint, PoliceOfficer, SOSAlert } from "@/types";
import { getGlobalComplaints, updateGlobalComplaint, assignPoliceOfficerToComplaint, addInvestigationUpdateToComplaint, formatCaseId } from "@/lib/complaintStore";
import { getGlobalSOSAlerts, resolveGlobalSOSAlert } from "@/lib/sosStore";

type AdminTab = "dashboard" | "police" | "citizens" | "complaints" | "fir" | "csr" | "sos";

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]} unauthenticatedRedirectPath="/admin/login">
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}

function AdminDashboardContent() {
  const router = useRouter();
  const { user, loading, signOutUser } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [complaintsList, setComplaintsList] = useState<Complaint[]>(() => getGlobalComplaints());
  const [loadingData, setLoadingData] = useState(false);
  const [citizenSearch, setCitizenSearch] = useState("");
  const [complaintSearch, setComplaintSearch] = useState("");
  const [complaintFilter, setComplaintFilter] = useState<string>("All");

  // Modals & Case Management State
  const [selectedViewCase, setSelectedViewCase] = useState<Complaint | null>(null);
  const [selectedViewTab, setSelectedViewTab] = useState<"kyc" | "evidence" | "timeline">("kyc");
  const [assigningCase, setAssigningCase] = useState<Complaint | null>(null);
  const [confirmActionCase, setConfirmActionCase] = useState<{
    caseItem: Complaint;
    action: "approve" | "reject";
  } | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");
  const [officerSearchQuery, setOfficerSearchQuery] = useState("");
  const [selectedOfficerId, setSelectedOfficerId] = useState<string | null>(null);

  // SOS Emergency Control Center State
  const [sosList, setSosList] = useState<SOSAlert[]>([]);
  const [sosSubTab, setSosSubTab] = useState<"active" | "history">("active");
  const [confirmSolveSOS, setConfirmSolveSOS] = useState<SOSAlert | null>(null);
  const [solvingSOS, setSolvingSOS] = useState(false);

  useEffect(() => {
    setSosList(getGlobalSOSAlerts());
  }, []);

  const activeSOSList = useMemo(() => sosList.filter((s) => s.status === "Active"), [sosList]);
  const solvedSOSList = useMemo(() => sosList.filter((s) => s.status === "Resolved"), [sosList]);

  const handleConfirmSolveSOS = () => {
    if (!confirmSolveSOS) return;
    setSolvingSOS(true);

    const updated = resolveGlobalSOSAlert(confirmSolveSOS.id, {
      name: user?.displayName || "Master Administrator",
      email: user?.email || "admin@demo.com",
      uid: user?.uid,
    });

    setSosList(updated);
    setConfirmSolveSOS(null);
    setSolvingSOS(false);
    toast.success(`Emergency SOS Alert (${confirmSolveSOS.id}) marked as Solved and stored in History.`);
  };

  useEffect(() => {
    async function loadAdminData() {
      if (!user) return;
      setLoadingData(true);

      const fallbackUsers: UserProfile[] = [
        {
          uid: "admin_demo_01",
          name: "Master Administrator",
          email: "admin@demo.com",
          role: "admin",
          department: "Public Safety & Law Enforcement Administration",
          createdAt: "2026-08-01T10:00:00.000Z",
        },
        {
          uid: "police_demo_01",
          name: "Insp. Vikram Sharma",
          email: "police.demo@example.com",
          role: "police",
          badgeNumber: "POL-704",
          rank: "Sub-Inspector",
          stationName: "Central Town Police Station",
          createdAt: "2026-08-05T12:00:00.000Z",
        },
        {
          uid: "citizen_demo_01",
          name: "Rajesh Kumar",
          email: "citizen.demo@example.com",
          role: "citizen",
          phone: "+91 9876543210",
          address: "12/A Civil Station Road, Central Ward",
          isKycCompleted: true,
          gender: "Male",
          bloodGroup: "O+",
          emergencyContactName: "Pooja Kumar",
          emergencyContactPhone: "+91 9876543211",
          createdAt: "2026-08-09T15:30:00.000Z",
        },
        {
          uid: "citizen_demo_02",
          name: "Priya Nair",
          email: "priya.nair@example.com",
          role: "citizen",
          phone: "+91 9446098765",
          address: "45 MG Road, North Division",
          isKycCompleted: true,
          gender: "Female",
          bloodGroup: "A+",
          emergencyContactName: "K. Nair",
          emergencyContactPhone: "+91 9446011223",
          createdAt: "2026-08-11T11:20:00.000Z",
        },
        {
          uid: "citizen_demo_03",
          name: "Amit Patel",
          email: "amit.patel@example.com",
          role: "citizen",
          phone: "+91 9823456789",
          address: "88 Ring Road, West Sector",
          isKycCompleted: false,
          gender: "Male",
          bloodGroup: "B+",
          emergencyContactName: "S. Patel",
          emergencyContactPhone: "+91 9823400000",
          createdAt: "2026-08-14T09:15:00.000Z",
        },
      ];

      const fallbackComplaints: Complaint[] = [
        {
          id: "FIR-2026-001",
          citizenId: "citizen_demo_01",
          type: "FIR",
          title: "Armed Robbery at Commercial Store",
          description: "Two unidentified suspects entered the grocery store at 9:30 PM with weapons and fled with cash register proceeds.",
          location: "Civil Station Road, Central Ward",
          status: "Pending",
          priority: "Critical",
          category: "Robbery",
          assignedOfficerId: null,
          assignedOfficerName: null,
          imageUrl: null,
          isVerified: true,
          createdAt: "2026-08-15T21:45:00.000Z",
        },
        {
          id: "CSR-2026-014",
          citizenId: "citizen_demo_02",
          type: "CSR",
          title: "Lost Official Documentation and Wallet",
          description: "Citizen misplaced wallet containing national ID card and driver's license near the bus terminal.",
          location: "Central Bus Station, Main Avenue",
          status: "Assigned",
          priority: "Low",
          category: "Lost Article",
          assignedOfficerId: "officer_3_arjun",
          assignedOfficerName: "Sub-Inspector Arjun Menon",
          imageUrl: null,
          isVerified: true,
          createdAt: "2026-08-16T10:15:00.000Z",
        },
        {
          id: "FIR-2026-003",
          citizenId: "citizen_demo_03",
          type: "FIR",
          title: "Cyber Financial Fraud / Phishing scam",
          description: "Unauthorized transaction of INR 45,000 executed via spoofed banking SMS link.",
          location: "Digital Crime Cell, Cyber Grid",
          status: "Pending",
          priority: "High",
          category: "Cybercrime",
          assignedOfficerId: null,
          assignedOfficerName: null,
          imageUrl: null,
          isVerified: false,
          createdAt: "2026-08-17T07:30:00.000Z",
        },
      ];

      try {
        if (db) {
          const usersSnap = await getDocs(collection(db, "users"));
          const uList: UserProfile[] = [];
          usersSnap.forEach((docSnap) => {
            uList.push(docSnap.data() as UserProfile);
          });
          setUsersList(uList.length > 0 ? uList : fallbackUsers);

          const compSnap = await getDocs(collection(db, "complaints"));
          const cList: Complaint[] = [];
          compSnap.forEach((docSnap) => {
            cList.push({ id: docSnap.id, ...(docSnap.data() as any) });
          });
          const merged = getGlobalComplaints();
          cList.forEach((c) => {
            if (!merged.some((m) => m.id === c.id)) {
              merged.push(c);
            }
          });
          setComplaintsList(merged);
        } else {
          setUsersList(fallbackUsers);
          setComplaintsList(getGlobalComplaints());
        }
      } catch (err) {
        console.warn("Firestore data load notice:", err);
        setUsersList(fallbackUsers);
        setComplaintsList(getGlobalComplaints());
      } finally {
        setLoadingData(false);
      }
    }

    loadAdminData();
  }, [user]);

  // Citizen directory filter
  const citizensList = useMemo(() => {
    const allCitizens = usersList.filter((u) => u.role === "citizen");
    if (!citizenSearch.trim()) return allCitizens;
    const q = citizenSearch.toLowerCase().trim();
    return allCitizens.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q))
    );
  }, [usersList, citizenSearch]);

  // Directory of available police officers
  const availableOfficers: PoliceOfficer[] = useMemo(() => {
    const fromUsers = usersList
      .filter((u) => u.role === "police")
      .map((u) => ({
        id: u.uid,
        policeId: u.officerId || u.badgeNumber || u.uid,
        name: u.name,
        badgeNumber: u.badgeNumber || "BADGE-000",
        email: u.email,
        phone: u.phone || "N/A",
        status: (u.isActive ? "Active" : "Active") as any,
        rank: u.rank || "Officer",
        stationName: u.stationName || "Central Police Station",
        postingLocation: u.stationAddress || "Central Precinct",
        joiningDate: u.createdAt ? u.createdAt.split("T")[0] : "2026-01-01",
        yearsOfService: 2,
        casesHandled: 8,
        casesSolved: 6,
      }));

    let localOfficers: PoliceOfficer[] = [];
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("crime_assist_police_officers_data");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            localOfficers = parsed;
          }
        }
      }
    } catch (e) {
      console.warn("Error reading local police officers in admin page:", e);
    }

    const map = new Map<string, PoliceOfficer>();
    INITIAL_SAMPLE_OFFICERS.forEach((off) => map.set(off.id, off));
    fromUsers.forEach((off) => map.set(off.id, off));
    localOfficers.forEach((off) => map.set(off.id || off.policeId, off));
    return Array.from(map.values());
  }, [usersList]);

  // Filter officers based on search box in Assignment Modal
  const filteredOfficers = useMemo(() => {
    if (!officerSearchQuery.trim()) return availableOfficers;
    const q = officerSearchQuery.toLowerCase().trim();
    return availableOfficers.filter(
      (off) =>
        off.name.toLowerCase().includes(q) ||
        off.badgeNumber.toLowerCase().includes(q) ||
        (off.policeId && off.policeId.toLowerCase().includes(q)) ||
        off.rank.toLowerCase().includes(q) ||
        off.stationName.toLowerCase().includes(q)
    );
  }, [availableOfficers, officerSearchQuery]);

  // Complaints dynamic filter by tab or pill & search bar
  const filteredComplaints = useMemo(() => {
    let result = complaintsList;
    if (activeTab === "fir") {
      result = result.filter((c) => c.type === "FIR");
    } else if (activeTab === "csr") {
      result = result.filter((c) => c.type === "CSR");
    }

    if (complaintFilter !== "All") {
      result = result.filter(
        (c) =>
          c.status.toLowerCase() === complaintFilter.toLowerCase() ||
          c.type.toLowerCase() === complaintFilter.toLowerCase() ||
          (c.priority && c.priority.toLowerCase() === complaintFilter.toLowerCase())
      );
    }

    if (complaintSearch.trim()) {
      const q = complaintSearch.toLowerCase().trim();
      result = result.filter((c) => {
        const citizenName =
          c.citizenName ||
          usersList.find((u) => u.uid === c.citizenId)?.name ||
          "";
        return (
          c.id.toLowerCase().includes(q) ||
          formatCaseId(c).toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          (c.location && c.location.toLowerCase().includes(q)) ||
          c.type.toLowerCase().includes(q) ||
          c.status.toLowerCase().includes(q) ||
          (c.category && c.category.toLowerCase().includes(q)) ||
          (c.assignedOfficerName && c.assignedOfficerName.toLowerCase().includes(q)) ||
          citizenName.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [complaintsList, activeTab, complaintFilter, complaintSearch, usersList]);

  // Handle police officer assignment
  const handleConfirmAssignment = async () => {
    if (!assigningCase || !selectedOfficerId) {
      toast.error("Please select a police officer from the list.");
      return;
    }

    const selectedOfficer = availableOfficers.find((o) => o.id === selectedOfficerId);
    if (!selectedOfficer) {
      toast.error("Selected police officer record not found.");
      return;
    }

    const isReassign = Boolean(
      assigningCase.assignedOfficerName &&
        assigningCase.assignedOfficerName !== "Not Assigned" &&
        assigningCase.assignedOfficerName !== "Unassigned"
    );

    const adminInfo = {
      uid: user?.uid || "ADMIN001",
      name: user?.displayName || "Master Administrator",
      email: user?.email || "admin@demo.com",
    };

    const updatedList = assignPoliceOfficerToComplaint(
      assigningCase.id,
      selectedOfficer,
      adminInfo
    );

    setComplaintsList(updatedList);

    const updatedCase = updatedList.find((c) => c.id === assigningCase.id);

    if (selectedViewCase?.id === assigningCase.id && updatedCase) {
      setSelectedViewCase(updatedCase);
    }

    const officerTitleName = selectedOfficer.rank && !selectedOfficer.name.startsWith(selectedOfficer.rank)
      ? `${selectedOfficer.rank} ${selectedOfficer.name}`
      : selectedOfficer.name;

    const assignedIdDisplay = selectedOfficer.policeId || selectedOfficer.badgeNumber || selectedOfficer.id;

    toast.success(
      isReassign
        ? `Case successfully reassigned to ${officerTitleName} (ID: ${assignedIdDisplay}).`
        : `Case successfully assigned to ${officerTitleName} (ID: ${assignedIdDisplay}).`
    );

    setAssigningCase(null);
    setSelectedOfficerId(null);
    setOfficerSearchQuery("");
  };

  // CSV Export for Citizens
  const handleDownloadCitizensCSV = () => {
    if (citizensList.length === 0) {
      toast.error("No citizen records available to download.");
      return;
    }

    const headers = ["Full Name", "Email Address", "Phone", "KYC Verified", "Address", "Registration Date"];
    const rows = citizensList.map((c) => [
      `"${c.name}"`,
      `"${c.email}"`,
      `"${c.phone || "-"}"`,
      `"${c.isKycCompleted ? "Verified" : "Pending"}"`,
      `"${c.address || "-"}"`,
      `"${c.createdAt || "-"}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `citizen_directory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Citizen directory CSV downloaded.");
  };

  // Printable View for Citizens
  const handlePrintCitizens = () => {
    if (citizensList.length === 0) {
      toast.error("No citizen records available to print.");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Citizen Directory — Crime Reporting System</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; }
            h1 { color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 8px; font-size: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 13px; }
            th { background-color: #f1f5f9; text-transform: uppercase; font-size: 11px; }
          </style>
        </head>
        <body>
          <h1>Official Citizen Registry (${citizensList.length} records)</h1>
          <table>
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Email Address</th>
                <th>Phone</th>
                <th>KYC Status</th>
                <th>Address</th>
              </tr>
            </thead>
            <tbody>
              ${citizensList
                .map(
                  (c) => `
                <tr>
                  <td><strong>${c.name}</strong></td>
                  <td>${c.email}</td>
                  <td>${c.phone || "-"}</td>
                  <td>${c.isKycCompleted ? "KYC Verified" : "Pending"}</td>
                  <td>${c.address || "-"}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  // Sign Out Handler
  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast.success("Signed out from System Admin.");
      router.push("/admin/login");
    } catch (err: any) {
      toast.error(err?.message || "Failed to sign out.");
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Loading System Administrator Console...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors font-sans antialiased">
      
      {/* ========================================================================= */}
      {/* 1. LEFT ADMIN SIDEBAR (240px Width, Full Height)                          */}
      {/* ========================================================================= */}
      <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0 shadow-sm min-h-screen">
        
        <div className="space-y-6">
          
          {/* Top Branding Header */}
          <div className="flex items-center space-x-3 px-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 flex items-center justify-center text-white font-bold shadow-md shadow-red-500/20 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white leading-tight">System Admin</h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Control Center</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            
            {/* 1. Dashboard */}
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            {/* 2. Police Management */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab("police")}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "police"
                    ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <ShieldCheck className="w-4 h-4 text-red-600 dark:text-red-400" />
                  <span>Police Management</span>
                </div>
              </button>

              <button
                onClick={() => setActiveTab("police")}
                className={`w-full flex items-center space-x-2 pl-9 pr-4 py-2 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                  activeTab === "police"
                    ? "text-red-600 dark:text-red-400 font-bold bg-red-50/50 dark:bg-red-950/20"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5" />
                <span>Police Officer Management</span>
              </button>
            </div>

            {/* 3. Citizen Management */}
            <button
              onClick={() => setActiveTab("citizens")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "citizens"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <UsersIcon className="w-4 h-4" />
              <span>Citizen Management</span>
            </button>

            {/* 4. Complaints */}
            <button
              onClick={() => setActiveTab("complaints")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "complaints"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Complaints &amp; Cases</span>
            </button>

            {/* 5. FIR */}
            <button
              onClick={() => setActiveTab("fir")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "fir"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>FIR Registry</span>
            </button>

            {/* 6. CSR */}
            <button
              onClick={() => setActiveTab("csr")}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "csr"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>CSR Records</span>
            </button>

            {/* 7. Emergency SOS */}
            <button
              onClick={() => setActiveTab("sos")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === "sos"
                  ? "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-l-4 border-red-600 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 animate-pulse" />
                <span>Emergency SOS</span>
              </div>
              {activeSOSList.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white animate-bounce">
                  {activeSOSList.length}
                </span>
              )}
            </button>

          </nav>

        </div>

        {/* Sidebar Footer */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Appearance</span>
            <ThemeToggle />
          </div>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center space-x-2 px-4 py-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 dark:hover:text-red-400 transition-colors border border-slate-200 dark:border-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>

      </aside>

      {/* ========================================================================= */}
      {/* 2. RIGHT MAIN CONTENT AREA                                                */}
      {/* ========================================================================= */}
      <main className="flex-1 p-6 sm:p-10 space-y-8 overflow-y-auto">
        
        {/* VIEW 1: DASHBOARD */}
        {activeTab === "dashboard" && (
          <div className="space-y-8 animate-fadeIn">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
              <div className="flex items-center space-x-3 mb-1">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-red-500/20 shrink-0">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  System Administrator Dashboard
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                Master oversight for public safety operations, personnel provisioning, and jurisdictional analytics.
              </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-red-400 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Officers</span>
                  <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center">
                    <UsersIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-black text-slate-900 dark:text-white">{availableOfficers.length}</div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">Enrolled in law enforcement grid</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-emerald-400 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Duty</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-black text-slate-900 dark:text-white">{availableOfficers.filter(o => o.status === "Active").length}</div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">Ready for emergency &amp; case dispatch</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-blue-400 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Police Stations</span>
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-black text-slate-900 dark:text-white">1</div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">Jurisdictions &amp; Precincts active</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:border-amber-400 transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Cases</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-3xl font-black text-slate-900 dark:text-white">{complaintsList.length}</div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">FIR &amp; CSR citizen petitions logged</p>
                </div>
              </div>
            </div>

            {/* Quick Access Operational Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div
                onClick={() => setActiveTab("police")}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-red-500 transition-all cursor-pointer group space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400 flex items-center justify-center font-bold">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-red-600 transition-colors">
                    Police Officer Management
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Enroll police officers, manage postings, track solved cases, and provision login credentials.
                  </p>
                </div>
                <div className="pt-2 flex items-center text-xs font-bold text-red-600 dark:text-red-400">
                  <span>Manage Officers &rarr;</span>
                </div>
              </div>

              <div
                onClick={() => setActiveTab("citizens")}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-red-500 transition-all cursor-pointer group space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center font-bold">
                    <UsersIcon className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-red-600 transition-colors">
                    Citizen Management
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Monitor public user accounts, identity verification records (KYC), and emergency contacts.
                  </p>
                </div>
                <div className="pt-2 flex items-center text-xs font-bold text-red-600 dark:text-red-400">
                  <span>View Citizens &rarr;</span>
                </div>
              </div>

              <div
                onClick={() => setActiveTab("complaints")}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-red-500 transition-all cursor-pointer group space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-red-600 transition-colors" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-red-600 transition-colors">
                    FIR &amp; CSR Records Registry
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Inspect citizen petitions via One View, verify evidence media, and assign jurisdictional officers.
                  </p>
                </div>
                <div className="pt-2 flex items-center text-xs font-bold text-red-600 dark:text-red-400">
                  <span>Review &amp; Assign Cases &rarr;</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: POLICE MANAGEMENT */}
        {activeTab === "police" && <PoliceManagement />}

        {/* VIEW 3: CITIZEN MANAGEMENT */}
        {activeTab === "citizens" && (
          <div className="space-y-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
              <div>
                <div className="flex items-center space-x-3 mb-1">
                  <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-500/20 shrink-0">
                    <UsersIcon className="w-5 h-5" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Citizen Management
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                  Monitor registered citizens, identity verification (KYC), contact directory, and complaint activity.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleDownloadCitizensCSV}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                <button
                  onClick={handlePrintCitizens}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Directory</span>
                </button>
              </div>
            </div>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={citizenSearch}
                onChange={(e) => setCitizenSearch(e.target.value)}
                placeholder="Search citizen by name, email, phone, location..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-sm"
              />
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">#</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">CITIZEN NAME</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">EMAIL &amp; PHONE</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">KYC STATUS</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">ADDRESS &amp; EMERGENCY</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">REGISTERED</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {citizensList.length > 0 ? (
                      citizensList.map((c, index) => (
                        <tr key={c.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-5 py-4 text-xs font-mono font-bold text-slate-400">{index + 1}</td>
                          <td className="px-5 py-4">
                            <div className="text-xs font-bold text-slate-900 dark:text-white">{c.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">UID: {c.uid}</div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="text-xs font-medium text-slate-800 dark:text-slate-200">{c.email}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{c.phone || "-"}</div>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                c.isKycCompleted
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                              }`}
                            >
                              {c.isKycCompleted ? "KYC Verified" : "Pending Verification"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-400">
                            <div>{c.address || "-"}</div>
                            {c.emergencyContactPhone && (
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                Emg: {c.emergencyContactName} ({c.emergencyContactPhone})
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 text-xs font-mono text-slate-500">
                            {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                          No citizen records found matching your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================================= */}
        {/* VIEW 4, 5 & 6: FIR REGISTRY & CSR RECORDS MANAGEMENT                   */}
        {/* ======================================================================= */}
        {(activeTab === "complaints" || activeTab === "fir" || activeTab === "csr") && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Section Header */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-2">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 text-white flex items-center justify-center shadow-md shadow-red-500/20 shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    First Information Report (FIR) Registry &amp; Community Service Register (CSR) Records
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                    Official case audit console for citizen complaints, One View detail inspection, and police officer assignment.
                  </p>
                </div>
              </div>
            </div>

            {/* Search Bar & Search Button */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={complaintSearch}
                    onChange={(e) => setComplaintSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && complaintSearch.trim()) {
                        toast.info(`Search filter applied for "${complaintSearch.trim()}"`);
                      }
                    }}
                    placeholder="Search by Case ID, Citizen Name, Title, Location, Category, or Police Officer..."
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-inner"
                  />
                  {complaintSearch && (
                    <button
                      type="button"
                      onClick={() => setComplaintSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Clear search input"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (complaintSearch.trim()) {
                        toast.success(`Search records filtered by "${complaintSearch.trim()}"`);
                      } else {
                        toast.info("Please enter a term to search FIR and CSR records.");
                      }
                    }}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs font-bold shadow-md shadow-red-600/20 flex items-center justify-center space-x-2 transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search</span>
                  </button>

                  {complaintSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setComplaintSearch("");
                        toast.info("Search query reset.");
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {complaintSearch.trim() && (
                <div className="flex items-center space-x-2 pt-1">
                  <span className="text-[11px] text-slate-400 font-medium">Active Search Keyword:</span>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 text-[11px] font-bold font-mono">
                    <span>"{complaintSearch.trim()}"</span>
                    <button
                      type="button"
                      onClick={() => setComplaintSearch("")}
                      className="ml-1 text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      &times;
                    </button>
                  </span>
                </div>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {["All", "FIR", "CSR", "Pending", "Approved", "Assigned", "Rejected", "Investigating", "Resolved", "Critical"].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setComplaintFilter(filter)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      complaintFilter === filter
                        ? "bg-red-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono">
                Showing {filteredComplaints.length} Records
              </div>
            </div>

            {/* FIR & CSR Data Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">CASE ID</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">CITIZEN</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">TYPE / TITLE</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">DATE SUBMITTED</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">LOCATION</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">CURRENT STATUS</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400">ASSIGNED POLICE OFFICER</th>
                      <th className="px-5 py-4 text-[11px] font-mono font-extrabold uppercase text-slate-500 dark:text-slate-400 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredComplaints.length > 0 ? (
                      filteredComplaints.map((comp) => {
                        const citizenName =
                          comp.citizenName ||
                          usersList.find((u) => u.uid === comp.citizenId)?.name ||
                          "Citizen Complainant";
                        const isAssigned = Boolean(
                          comp.assignedOfficerName &&
                            comp.assignedOfficerName !== "Not Assigned" &&
                            comp.assignedOfficerName !== "Unassigned"
                        );

                        return (
                          <tr key={comp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                            {/* Case ID */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className="font-mono text-xs font-black text-red-600 dark:text-red-400">
                                {formatCaseId(comp)}
                              </span>
                            </td>

                            {/* Citizen Name */}
                            <td className="px-5 py-4">
                              <div className="text-xs font-bold text-slate-900 dark:text-white">
                                {citizenName}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                UID: {comp.citizenId.substring(0, 14)}
                              </div>
                            </td>

                            {/* Complaint Type & Title */}
                            <td className="px-5 py-4">
                              <div className="flex items-center space-x-2">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  comp.type === "FIR"
                                    ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300"
                                    : "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                                }`}>
                                  {comp.type}
                                </span>
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[200px]" title={comp.title}>
                                  {comp.title}
                                </span>
                              </div>
                              {comp.category && (
                                <span className="text-[11px] text-slate-400 block mt-0.5">Category: {comp.category}</span>
                              )}
                            </td>

                            {/* Date Submitted */}
                            <td className="px-5 py-4 whitespace-nowrap text-xs font-mono text-slate-600 dark:text-slate-300">
                              {new Date(comp.createdAt).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>

                            {/* Location */}
                            <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300 max-w-[150px] truncate" title={comp.location}>
                              {comp.location}
                            </td>

                            {/* Current Status */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                comp.status === "Approved" || comp.status === "Resolved"
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-200 dark:border-emerald-800"
                                  : comp.status === "Rejected"
                                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-800"
                                  : comp.status === "Assigned" || comp.status === "Investigating"
                                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 border-blue-200 dark:border-blue-800"
                                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-600 border-amber-200 dark:border-amber-800"
                              }`}>
                                {comp.status}
                              </span>
                            </td>

                            {/* Assigned Police Officer */}
                            <td className="px-5 py-4 whitespace-nowrap text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {isAssigned ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                  {comp.assignedOfficerName}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic">Not Assigned</span>
                              )}
                            </td>

                            {/* Actions Buttons */}
                            <td className="px-5 py-4 whitespace-nowrap text-right space-x-2">
                              {/* 1. One View Button (Primary / Blue) */}
                              <button
                                onClick={() => {
                                  setSelectedViewCase(comp);
                                  setSelectedViewTab("kyc");
                                }}
                                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>One View</span>
                              </button>

                              {/* 1b. Investigation Timeline & Case Logs Button */}
                              <button
                                onClick={() => {
                                  setSelectedViewCase(comp);
                                  setSelectedViewTab("timeline");
                                }}
                                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Log</span>
                              </button>

                              {/* 2. Approve & Reject for Pending Cases */}
                              {comp.status === "Pending" ? (
                                <>
                                  <button
                                    onClick={() => setConfirmActionCase({ caseItem: comp, action: "approve" })}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setRejectionReasonInput("");
                                      setConfirmActionCase({ caseItem: comp, action: "reject" });
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              ) : comp.status === "Approved" ? (
                                /* For Approved Cases: Assign Button */
                                <button
                                  onClick={() => {
                                    setAssigningCase(comp);
                                    setSelectedOfficerId(comp.assignedOfficerId || null);
                                    setOfficerSearchQuery("");
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Assign Officer</span>
                                </button>
                              ) : comp.status === "Rejected" ? (
                                /* For Rejected Cases: Status Badge */
                                <span className="inline-flex items-center px-3 py-1 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-xs font-extrabold border border-rose-200 dark:border-rose-800">
                                  <X className="w-3.5 h-3.5 mr-1" />
                                  Rejected
                                </span>
                              ) : (
                                /* For Assigned / In Progress Cases: Reassign Button */
                                <button
                                  onClick={() => {
                                    setAssigningCase(comp);
                                    setSelectedOfficerId(comp.assignedOfficerId || null);
                                    setOfficerSearchQuery("");
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm inline-flex items-center space-x-1 transition-all cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Reassign</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                          No FIR or CSR cases found matching your filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 7. EMERGENCY SOS TAB CONTENT */}
        {activeTab === "sos" && (
          <div className="space-y-6">
            
            {/* Header & Control Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-red-700 via-rose-700 to-red-800 p-6 sm:p-8 rounded-3xl text-white shadow-xl">
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-2xl bg-white/20 backdrop-blur-md">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight">Emergency SOS Control Center</h1>
                </div>
                <p className="text-xs sm:text-sm text-red-100 max-w-2xl leading-relaxed">
                  Real-time distress signals transmitted by citizens with live GPS coordinates. Immediate response and status management.
                </p>
              </div>

              {/* Sub-Tab Navigation */}
              <div className="flex items-center p-1.5 rounded-2xl bg-black/20 backdrop-blur-md border border-white/10 self-start sm:self-auto">
                <button
                  onClick={() => setSosSubTab("active")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                    sosSubTab === "active"
                      ? "bg-white text-red-700 shadow-md"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Active Alerts ({activeSOSList.length})</span>
                </button>

                <button
                  onClick={() => setSosSubTab("history")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                    sosSubTab === "history"
                      ? "bg-white text-red-700 shadow-md"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>History ({solvedSOSList.length})</span>
                </button>
              </div>
            </div>

            {/* TAB 1: ACTIVE EMERGENCY SOS ALERTS */}
            {sosSubTab === "active" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping mr-1" />
                    <span>Active Emergency Distress Beacons</span>
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Showing {activeSOSList.length} active emergency alert(s)
                  </span>
                </div>

                {activeSOSList.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {activeSOSList.map((sos) => (
                      <div
                        key={sos.id}
                        className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-red-500/80 shadow-xl dark:shadow-red-950/20 relative space-y-4 flex flex-col justify-between hover:border-red-600 transition-all"
                      >
                        {/* Top Badge & Time */}
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                          <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                            <span>Active Emergency</span>
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(sos.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>

                        {/* Citizen Information */}
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center font-bold text-sm border border-red-100 dark:border-red-900/50">
                              {sos.citizenName ? sos.citizenName.charAt(0).toUpperCase() : "C"}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                {sos.citizenName || "Verified Citizen"}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                ID: {sos.citizenId}
                              </p>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                            <div className="flex items-center space-x-2">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-semibold">{sos.citizenPhone || "Mobile not listed"}</span>
                            </div>
                            {sos.citizenEmail && (
                              <div className="flex items-center space-x-2">
                                <Mail className="w-3.5 h-3.5 text-slate-400" />
                                <span>{sos.citizenEmail}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Location Details */}
                        <div className="p-3.5 rounded-2xl bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 space-y-1 text-xs">
                          <div className="flex items-center space-x-1.5 font-bold text-red-700 dark:text-red-400">
                            <MapPin className="w-4 h-4 shrink-0" />
                            <span>GPS Location Coordinates</span>
                          </div>
                          <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 pt-0.5">
                            Lat: <strong>{sos.location.latitude}</strong> • Lng: <strong>{sos.location.longitude}</strong>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 italic">
                            {sos.location.address || "GPS Position Captured"}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <a
                            href={`https://www.google.com/maps?q=${sos.location.latitude},${sos.location.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors border border-slate-200 dark:border-slate-700"
                          >
                            <MapPin className="w-3.5 h-3.5 text-red-600" />
                            <span>View on Map</span>
                          </a>

                          <button
                            onClick={() => setConfirmSolveSOS(sos)}
                            className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Solved</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">All Emergency Distresses Clear</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      No active Emergency SOS alerts reported at this time. All historical alerts have been resolved and stored in History.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: RESOLVED HISTORY */}
            {sosSubTab === "history" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Permanent Solved SOS History Log</span>
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Total {solvedSOSList.length} resolved record(s)
                  </span>
                </div>

                {solvedSOSList.length > 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                        <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="px-6 py-4">Citizen Details</th>
                            <th className="px-6 py-4">Location & Coordinates</th>
                            <th className="px-6 py-4">Triggered Time</th>
                            <th className="px-6 py-4">Solved Time & Admin</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {solvedSOSList.map((sos) => (
                            <tr key={sos.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/50 transition-colors">
                              <td className="px-6 py-4 font-medium">
                                <div className="font-bold text-slate-900 dark:text-white">{sos.citizenName || "Citizen"}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">{sos.citizenPhone || sos.citizenEmail || sos.citizenId}</div>
                              </td>

                              <td className="px-6 py-4 font-mono text-[11px]">
                                <div>Lat: {sos.location.latitude}, Lng: {sos.location.longitude}</div>
                                <div className="text-slate-400 font-sans text-[10px]">{sos.location.address || "Captured Location"}</div>
                              </td>

                              <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                                {new Date(sos.timestamp).toLocaleString()}
                              </td>

                              <td className="px-6 py-4">
                                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                                  {sos.resolvedAt ? new Date(sos.resolvedAt).toLocaleString() : "Resolved"}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  By: {sos.resolvedByName || sos.resolvedBy || "System Admin"}
                                </div>
                              </td>

                              <td className="px-6 py-4 text-right">
                                <a
                                  href={`https://www.google.com/maps?q=${sos.location.latitude},${sos.location.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors"
                                >
                                  <MapPin className="w-3.5 h-3.5 text-red-600" />
                                  <span>View Map</span>
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-medium">
                    No solved SOS history records available yet.
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>

      {/* SOLVE CONFIRMATION MODAL FOR SOS */}
      {confirmSolveSOS && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center space-x-3 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Confirm Solved Status</h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to mark Emergency SOS alert <strong className="font-mono text-slate-900 dark:text-white">{confirmSolveSOS.id}</strong> for <strong className="text-slate-900 dark:text-white">{confirmSolveSOS.citizenName || "Citizen"}</strong> as <strong>Solved</strong>?
              This will update its status and record your admin details in the permanent history log.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmSolveSOS(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSolveSOS}
                disabled={solvingSOS}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5 cursor-pointer"
              >
                {solvingSOS ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{solvingSOS ? "Marking Solved..." : "Confirm Solved"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. ONE VIEW MODAL — Complete Citizen Case Information                     */}
      {/* ========================================================================= */}
      {selectedViewCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-black px-2.5 py-1 rounded bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                    {formatCaseId(selectedViewCase)}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {selectedViewCase.type}
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedViewCase.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedViewCase(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 text-xs font-bold">
              <button
                onClick={() => setSelectedViewTab("kyc")}
                className={`pb-2 border-b-2 transition-colors ${
                  selectedViewTab === "kyc"
                    ? "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400 font-extrabold"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                Complainant KYC & Overview
              </button>
              <button
                onClick={() => setSelectedViewTab("evidence")}
                className={`pb-2 border-b-2 transition-colors ${
                  selectedViewTab === "evidence"
                    ? "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400 font-extrabold"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                Evidence Gallery
              </button>
              <button
                onClick={() => setSelectedViewTab("timeline")}
                className={`pb-2 border-b-2 transition-colors ${
                  selectedViewTab === "timeline"
                    ? "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400 font-extrabold"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                Investigation Timeline & Case Logs
              </button>
            </div>

            {/* Case Details Body */}
            <div className="space-y-6 text-xs sm:text-sm">
              
              {/* TAB 1: KYC & OVERVIEW */}
              {selectedViewTab === "kyc" && (
                <>
                  {/* Citizen Details */}
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-[11px] font-mono font-bold text-red-600 dark:text-red-400 uppercase tracking-widest">
                      Complainant Information
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Full Name:</span>
                        <strong className="text-slate-900 dark:text-white">
                          {selectedViewCase.citizenName || usersList.find((u) => u.uid === selectedViewCase.citizenId)?.name || "Registered Citizen"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Citizen UID:</span>
                        <span className="font-mono">{selectedViewCase.citizenId}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Email / Phone:</span>
                        <span>{usersList.find((u) => u.uid === selectedViewCase.citizenId)?.email || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Address:</span>
                        <span>{usersList.find((u) => u.uid === selectedViewCase.citizenId)?.address || selectedViewCase.location}</span>
                      </div>

                      {(() => {
                        const citizenUser = usersList.find((u) => u.uid === selectedViewCase.citizenId);
                        const kycDocUrl = citizenUser?.kycDocumentUrl;
                        if (!kycDocUrl) return null;
                        return (
                          <div className="sm:col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                            <div>
                              <span className="text-slate-400 block text-[11px]">Uploaded KYC Identity Document:</span>
                              <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                                {citizenUser?.kycDocumentName || "Government ID Document"}
                              </span>
                            </div>
                            <a
                              href={kycDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>View KYC Document</span>
                            </a>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Incident Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="text-[11px] text-slate-400 block">Category:</span>
                      <strong className="text-slate-900 dark:text-white font-bold">{selectedViewCase.category || selectedViewCase.type}</strong>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="text-[11px] text-slate-400 block">Priority:</span>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-xs font-bold ${
                        selectedViewCase.priority === "Critical"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : selectedViewCase.priority === "High"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                      }`}>
                        {selectedViewCase.priority || "Medium"}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="text-[11px] text-slate-400 block">Submission Date:</span>
                      <strong className="text-slate-900 dark:text-white font-mono">
                        {new Date(selectedViewCase.createdAt).toLocaleDateString()}
                      </strong>
                    </div>
                  </div>

                  {/* Location & Full Description */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <MapPin className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span>Incident Location: {selectedViewCase.location}</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Detailed Incident Description</span>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-xs">
                        {selectedViewCase.description}
                      </p>
                    </div>
                  </div>

                  {/* Officer Assignment Status */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-red-500/10 via-rose-500/5 to-transparent border border-red-200 dark:border-red-900/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">ASSIGNED POLICE OFFICER</span>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {selectedViewCase.assignedOfficerName || "Not Assigned"}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setAssigningCase(selectedViewCase);
                          setSelectedViewCase(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md cursor-pointer"
                      >
                        {selectedViewCase.assignedOfficerName ? "Reassign Officer" : "Assign Officer"}
                      </button>
                    </div>

                    {selectedViewCase.assignedOfficerName && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-mono block">Police Officer ID</span>
                          <span className="font-mono font-bold text-red-600 dark:text-red-400">
                            {selectedViewCase.assignedOfficerId || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-mono block">Assigned At</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">
                            {selectedViewCase.assignedAt ? new Date(selectedViewCase.assignedAt).toLocaleString() : "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-mono block">Assignment Status</span>
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {selectedViewCase.assignmentStatus || "ASSIGNED"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Assignment History Log (If reassigned) */}
                  {Array.isArray(selectedViewCase.assignmentHistory) && selectedViewCase.assignmentHistory.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Assignment Audit History ({selectedViewCase.assignmentHistory.length})</span>
                      <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 max-h-36 overflow-y-auto">
                        {selectedViewCase.assignmentHistory.map((item, idx) => (
                          <div key={idx} className="text-xs p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">{item.officerName}</span>
                              <span className="text-[11px] font-mono text-red-600 dark:text-red-400 ml-2">({item.officerId})</span>
                              <div className="text-[10px] text-slate-400">Assigned by {item.assignedBy} on {new Date(item.assignedAt).toLocaleString()}</div>
                            </div>
                            {item.unassignedAt ? (
                              <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">Reassigned</span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">Active</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: EVIDENCE */}
              {selectedViewTab === "evidence" && (
                <EvidenceViewer
                  evidenceFiles={selectedViewCase.evidenceFiles}
                  imageUrl={selectedViewCase.imageUrl}
                  complaintId={selectedViewCase.id}
                  citizenName={selectedViewCase.citizenName}
                />
              )}

              {/* TAB 3: INVESTIGATION TIMELINE & CASE LOGS */}
              {selectedViewTab === "timeline" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Investigation Timeline & Case Updates</span>
                  </div>

                  {/* Add Admin Log Note */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const input = form.elements.namedItem("adminLogNote") as HTMLInputElement;
                      const text = input?.value?.trim();
                      if (!text || !selectedViewCase) return;

                      const updated = addInvestigationUpdateToComplaint(selectedViewCase.id, {
                        officerId: user?.uid || "ADMIN001",
                        officerName: user?.displayName || "System Administrator",
                        message: text,
                      });
                      setComplaintsList(updated);
                      const refreshed = updated.find((c) => c.id === selectedViewCase.id);
                      if (refreshed) setSelectedViewCase(refreshed);
                      input.value = "";
                      toast.success("Admin investigation note logged into timeline.");
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      name="adminLogNote"
                      placeholder="Add official admin log note to case timeline..."
                      className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Add Log
                    </button>
                  </form>

                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {Array.isArray(selectedViewCase.investigationTimeline) && selectedViewCase.investigationTimeline.length > 0 ? (
                      selectedViewCase.investigationTimeline.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-red-600 dark:text-red-400">
                              {item.officerName} <span className="font-mono text-slate-400">({item.officerId})</span>
                            </span>
                            <span className="text-slate-400 font-mono text-[10px]">
                              {new Date(item.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                            {item.message}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
                        No investigation timeline logs recorded for this case yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t border-slate-200 dark:border-slate-800 pt-4">
              <button
                onClick={() => setSelectedViewCase(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close Case View
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. ASSIGN POLICE OFFICER MODAL — Officer Selection & Search               */}
      {/* ========================================================================= */}
      {assigningCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Assign Police Officer
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select an active law enforcement officer to take ownership of case <strong className="font-mono text-red-600 dark:text-red-400">{formatCaseId(assigningCase)}</strong> ({assigningCase.title})
                </p>
              </div>

              <button
                onClick={() => {
                  setAssigningCase(null);
                  setSelectedOfficerId(null);
                  setOfficerSearchQuery("");
                }}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Officer Search Box */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Search Available Police Officers
              </label>
              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={officerSearchQuery}
                    onChange={(e) => setOfficerSearchQuery(e.target.value)}
                    placeholder="Search police officer..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <button
                  type="button"
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs shadow-sm hover:opacity-90"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Officer List Container */}
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Available Police Personnel ({filteredOfficers.length})
              </span>

              {filteredOfficers.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {filteredOfficers.map((off) => {
                    const isSelected = selectedOfficerId === off.id;
                    return (
                      <div
                        key={off.id}
                        onClick={() => setSelectedOfficerId(off.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "bg-red-50/80 dark:bg-red-950/50 border-red-500 shadow-md ring-2 ring-red-500/20"
                            : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                            isSelected ? "bg-red-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}>
                            {off.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {off.rank} {off.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              Badge: {off.badgeNumber || off.policeId} • {off.stationName}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                            {off.status || "Active"}
                          </span>
                          <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                            isSelected ? "bg-red-600 border-red-600 text-white" : "border-slate-300 dark:border-slate-700"
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 font-medium space-y-1">
                  <ShieldAlert className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="font-bold text-slate-700 dark:text-slate-300">No police officers found.</div>
                  <div className="text-[11px] text-slate-400">Try searching with a different officer name, rank, or badge number.</div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  setAssigningCase(null);
                  setSelectedOfficerId(null);
                  setOfficerSearchQuery("");
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmAssignment}
                disabled={!selectedOfficerId}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {assigningCase.assignedOfficerName && assigningCase.assignedOfficerName !== "Not Assigned"
                    ? "Reassign Officer"
                    : "Assign Officer"}
                </span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. CONFIRMATION DIALOG MODAL — Approve or Reject Citizen Case              */}
      {/* ========================================================================= */}
      {confirmActionCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            
            {/* Modal Header */}
            <div className="flex items-center space-x-3.5">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0 ${
                confirmActionCase.action === "approve"
                  ? "bg-emerald-600 shadow-emerald-500/20"
                  : "bg-rose-600 shadow-rose-500/20"
              }`}>
                {confirmActionCase.action === "approve" ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {confirmActionCase.action === "approve" ? "Approve Citizen Petition" : "Reject Citizen Petition"}
                </h3>
                <p className="text-xs font-mono font-bold text-red-600 dark:text-red-400">
                  {formatCaseId(confirmActionCase.caseItem)} ({confirmActionCase.caseItem.type})
                </p>
              </div>
            </div>

            {/* Modal Body Info */}
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Case Title:</span>
                <strong className="text-slate-900 dark:text-white font-bold">{confirmActionCase.caseItem.title}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Location:</span>
                <span className="text-slate-700 dark:text-slate-300">{confirmActionCase.caseItem.location}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {confirmActionCase.action === "approve"
                ? "Are you sure you want to approve this petition? Approving marks it as verified and ready for police officer assignment."
                : "Are you sure you want to reject this petition? The citizen's portal status will be updated to Rejected immediately."}
            </p>

            {/* Optional Rejection Reason */}
            {confirmActionCase.action === "reject" && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Rejection Reason / Administrative Remarks:
                </label>
                <textarea
                  rows={3}
                  value={rejectionReasonInput}
                  onChange={(e) => setRejectionReasonInput(e.target.value)}
                  placeholder="Enter reason for rejecting this petition..."
                  className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            )}

            {/* Modal Action Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmActionCase(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  const isApprove = confirmActionCase.action === "approve";
                  const updates: Partial<Complaint> = isApprove
                    ? { status: "Approved", isVerified: true }
                    : {
                        status: "Rejected",
                        rejectionReason:
                          rejectionReasonInput.trim() || "Petition rejected after administrative review.",
                      };

                  const updatedList = updateGlobalComplaint(confirmActionCase.caseItem.id, updates);
                  setComplaintsList(updatedList);

                  if (selectedViewCase?.id === confirmActionCase.caseItem.id) {
                    setSelectedViewCase({ ...selectedViewCase, ...updates });
                  }

                  toast.success(
                    isApprove
                      ? `Case ${formatCaseId(confirmActionCase.caseItem)} approved successfully!`
                      : `Case ${formatCaseId(confirmActionCase.caseItem)} rejected.`
                  );
                  setConfirmActionCase(null);
                  setRejectionReasonInput("");
                }}
                className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-md transition-all flex items-center space-x-1.5 cursor-pointer ${
                  confirmActionCase.action === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20"
                    : "bg-rose-600 hover:bg-rose-500 shadow-rose-500/20"
                }`}
              >
                {confirmActionCase.action === "approve" ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Approval</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4" />
                    <span>Confirm Rejection</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
