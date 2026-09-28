"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Shield,
  Search,
  FileText,
  Radio,
  Navigation,
  Download,
  Loader2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { initialComplaints, initialIncidents, initialSOSAlerts, initialCaseLogs } from "@/lib/mockStore";
import { exportCaseToPDF } from "@/lib/pdfExport";
import { useAuth } from "@/context/AuthContext";
import { UserProfile, Complaint } from "@/types";
import { MapComponent } from "@/components/MapComponent";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TemporaryPasswordModal } from "@/components/police/TemporaryPasswordModal";
import { getGlobalComplaints, getOfficerAssignedComplaints, updateGlobalComplaint, addInvestigationUpdateToComplaint, formatCaseId } from "@/lib/complaintStore";

export default function PoliceCommandCenter() {
  return (
    <ProtectedRoute allowedRoles={["police", "admin"]} unauthenticatedRedirectPath="/police/login">
      <PoliceCommandContent />
    </ProtectedRoute>
  );
}

function PoliceCommandContent() {
  const router = useRouter();
  const { user, profile, loading, signOutUser } = useAuth();
  const [activeTab, setActiveTab] = useState<"dashboard" | "incidents" | "sos" | "profile">("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedCase, setSelectedCase] = useState<any | null>(null);

  const [modalTab, setModalTab] = useState<"kyc" | "evidence" | "timeline">("kyc");
  const [newLogText, setNewLogText] = useState("");

  const currentOfficer: UserProfile = {
    uid: user?.uid || "officer_active_uid",
    name: profile?.name || user?.displayName || "Station Officer",
    email: profile?.email || user?.email || "officer@jurisdiction.gov",
    role: "police",
    badgeNumber: profile?.badgeNumber || "POL-001",
    rank: profile?.rank || "Duty Officer",
    stationName: profile?.stationName || "Central Police Command",
    stationAddress: profile?.stationAddress || "District Police Station",
    mustChangePassword: profile?.mustChangePassword,
    createdAt: profile?.createdAt || new Date().toISOString(),
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Loading Police Command Center...</p>
        </div>
      </div>
    );
  }

  // Prevent bypassing password change: block dashboard and render mandatory modal
  if (profile?.mustChangePassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
        <TemporaryPasswordModal
          officerEmail={profile?.email || user?.email || ""}
          officerId={profile?.officerId || profile?.badgeNumber || ""}
        />
      </div>
    );
  }

  const assignedCasesOnly = getOfficerAssignedComplaints(currentOfficer);
  const sourceCases = currentOfficer.role === "police" ? assignedCasesOnly : getGlobalComplaints();

  const filteredIncidents = sourceCases.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      formatCaseId(c).toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.assignedOfficerName && c.assignedOfficerName.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "All" || c.status.toLowerCase().includes(statusFilter.toLowerCase());
    const matchesType = typeFilter === "All" || c.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleAddLogNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogText.trim() || !selectedCase) return;

    const updatedComplaints = addInvestigationUpdateToComplaint(
      selectedCase.id,
      {
        officerId: currentOfficer.uid || currentOfficer.badgeNumber || "officer",
        officerName: currentOfficer.name,
        message: newLogText.trim(),
      }
    );

    initialCaseLogs.unshift({
      id: `log_${Date.now()}`,
      complaintId: selectedCase.id,
      text: newLogText.trim(),
      authorId: currentOfficer.uid,
      authorName: currentOfficer.name,
      authorRole: "police",
      timestamp: new Date().toISOString(),
      isPublic: true,
    });

    const updatedTarget = updatedComplaints.find((c) => c.id === selectedCase.id);
    if (updatedTarget) {
      setSelectedCase(updatedTarget);
    }

    setNewLogText("");
    toast.success("Investigation Timeline note logged successfully!");
  };

  const handleStatusChange = (newStatus: string) => {
    if (selectedCase) {
      updateGlobalComplaint(selectedCase.id, { status: newStatus as any });
      setSelectedCase({ ...selectedCase, status: newStatus });

      initialCaseLogs.unshift({
        id: `log_${Date.now()}`,
        complaintId: selectedCase.id,
        text: `Investigation status changed to "${newStatus}" by ${currentOfficer.name} (${currentOfficer.rank}).`,
        authorId: currentOfficer.uid,
        authorName: currentOfficer.name,
        authorRole: "police",
        timestamp: new Date().toISOString(),
        isPublic: true,
      });

      toast.success(`Case status updated to "${newStatus}"`);
    }
  };

  const handleToggleBroadcast = () => {
    if (selectedCase) {
      selectedCase.isBroadcasted = !selectedCase.isBroadcasted;
      toast.success(
        selectedCase.isBroadcasted
          ? "Case broadcasted to public safety live feed!"
          : "Public broadcast disabled for this case."
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        
        {/* Header Badge */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-xs font-mono font-bold">
              <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>COMMAND RADAR • BADGE: {currentOfficer.badgeNumber}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{currentOfficer.stationName}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Officer: {currentOfficer.name} ({currentOfficer.rank})</p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setActiveTab("sos")}
              className="px-4 py-2.5 rounded-xl bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800 text-xs font-bold flex items-center space-x-2 animate-pulse"
            >
              <Radio className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>LIVE SOS RADAR ({initialSOSAlerts.length})</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "dashboard" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Dashboard & Metrics
          </button>
          <button
            onClick={() => setActiveTab("incidents")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "incidents" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Incident Register ({initialComplaints.length})
          </button>
          <button
            onClick={() => setActiveTab("sos")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "sos" ? "bg-red-600 text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Emergency SOS Radar
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "profile" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Officer Badge Profile
          </button>
        </div>

        {/* TAB 1: DASHBOARD & METRICS */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active Jurisdiction Cases</div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">14</div>
                <div className="text-[11px] text-blue-600 dark:text-blue-400 mt-2 font-medium">Central District</div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs text-slate-500 dark:text-slate-400">Pending Verification</div>
                <div className="text-3xl font-extrabold text-amber-500 mt-1">3</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Requires officer review</div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs text-slate-500 dark:text-slate-400">Resolved Cases</div>
                <div className="text-3xl font-extrabold text-emerald-500 mt-1">28</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">This Month</div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active SOS Signals</div>
                <div className="text-3xl font-extrabold text-red-500 mt-1">1</div>
                <div className="text-[11px] text-red-600 dark:text-red-400 mt-2 font-medium">Live Radar Feed</div>
              </div>
            </div>

            {/* Quick Action Table */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Filed FIRs & CSRs</h3>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                    <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 font-mono">
                      <tr>
                        <th className="p-4">Type</th>
                        <th className="p-4">Title / Category</th>
                        <th className="p-4">Location</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {initialComplaints.slice(0, 3).map((c) => (
                        <tr key={c.id}>
                          <td className="p-4 font-mono font-bold text-blue-600 dark:text-blue-400">{c.type}</td>
                          <td className="p-4 font-bold text-slate-900 dark:text-white">{c.title}</td>
                          <td className="p-4 text-slate-600 dark:text-slate-400">{c.location}</td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                              {c.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setSelectedCase(c)}
                              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold"
                            >
                              Inspect File
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: INCIDENT REGISTER */}
        {activeTab === "incidents" && (
          <div className="space-y-4">
            
            {/* Search & Filter Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center shadow-sm">
              <div className="flex items-center gap-2 w-full md:w-auto flex-1">
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && searchQuery.trim()) {
                        toast.info(`Search filter applied for "${searchQuery.trim()}"`);
                      }
                    }}
                    placeholder="Search FIR, title, location, officer..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (searchQuery.trim()) {
                      toast.success(`Filtered incidents by "${searchQuery.trim()}"`);
                    } else {
                      toast.info("Showing all incidents");
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
              </div>

              <div className="flex items-center space-x-3 w-full md:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="All">All Types (FIR & CSR)</option>
                  <option value="FIR">FIR Only</option>
                  <option value="CSR">CSR Only</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-400 uppercase font-mono border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">Reference</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Incident Description</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredIncidents.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-4 font-mono font-bold text-blue-600 dark:text-blue-400">{formatCaseId(c)}</td>
                        <td className="p-4 font-bold text-slate-900 dark:text-white">{c.type}</td>
                        <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">{c.title}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">{c.location}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                            {c.status}
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => {
                              setSelectedCase(c);
                              setModalTab("kyc");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
                          >
                            Open Case File
                          </button>
                          <button
                            onClick={() => {
                              setSelectedCase(c);
                              setModalTab("timeline");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs inline-flex items-center space-x-1"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Log</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: EMERGENCY SOS RADAR */}
        {activeTab === "sos" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Radio className="w-5 h-5 text-red-500 animate-ping" />
                <span>Live Emergency Distress Signal Feed & Safety Heatmap</span>
              </h3>
            </div>

            {/* Interactive Google Maps Emergency Hotspot Radar */}
            <MapComponent
              title="Live Police SOS Radar & Command Grid"
              height="400px"
              markers={initialSOSAlerts.map((sos) => ({
                id: sos.id,
                title: `${sos.citizenName} (${sos.status} Emergency)`,
                category: "Emergency SOS",
                lat: sos.location.latitude,
                lng: sos.location.longitude,
                status: sos.status,
                description: `Phone: ${sos.citizenPhone} • Reported at ${new Date(sos.timestamp).toLocaleTimeString()}`,
              }))}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {initialSOSAlerts.map((sos) => (
                <div key={sos.id} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border-2 border-red-500/50 space-y-4 shadow-xl">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-mono font-bold uppercase tracking-wider">
                        {sos.status} EMERGENCY
                      </span>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">{sos.citizenName}</h4>
                      <div className="text-xs text-slate-600 dark:text-slate-300">Phone: {sos.citizenPhone}</div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{new Date(sos.timestamp).toLocaleTimeString()}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono space-y-1">
                    <div>Latitude: <span className="text-red-600 dark:text-red-400 font-bold">{sos.location.latitude}° N</span></div>
                    <div>Longitude: <span className="text-red-600 dark:text-red-400 font-bold">{sos.location.longitude}° E</span></div>
                  </div>

                  <div className="flex gap-2">
                    <a
                      href={`https://maps.google.com/?q=${sos.location.latitude},${sos.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-lg"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Navigate via Google Maps</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: OFFICER BADGE PROFILE */}
        {activeTab === "profile" && (
          <div className="max-w-2xl bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
              Officer Credentials & Station Assignment
            </h3>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div><span className="text-slate-500 dark:text-slate-400">Officer Name:</span> <strong className="text-slate-900 dark:text-white block mt-0.5">{currentOfficer.name}</strong></div>
              <div><span className="text-slate-500 dark:text-slate-400">Badge Number:</span> <strong className="text-blue-600 dark:text-blue-400 font-mono block mt-0.5">{currentOfficer.badgeNumber}</strong></div>
              <div><span className="text-slate-500 dark:text-slate-400">Rank:</span> <strong className="text-slate-900 dark:text-white block mt-0.5">{currentOfficer.rank}</strong></div>
              <div><span className="text-slate-500 dark:text-slate-400">Police Station:</span> <strong className="text-slate-900 dark:text-white block mt-0.5">{currentOfficer.stationName}</strong></div>
              <div className="col-span-2"><span className="text-slate-500 dark:text-slate-400">Station Address:</span> <strong className="text-slate-900 dark:text-white block mt-0.5">{currentOfficer.stationAddress}</strong></div>
            </div>
          </div>
        )}

        {/* CASE INVESTIGATION MODAL */}
        {selectedCase && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">{selectedCase.type} FILE: {formatCaseId(selectedCase)}</span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedCase.title}</h3>
                </div>
                <button onClick={() => setSelectedCase(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">✕</button>
              </div>

              {/* Status & Control Bar */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold">Status:</span>
                  <select
                    value={selectedCase.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="Assigned">Assigned</option>
                    <option value="Under Investigation">Under Investigation</option>
                    <option value="Investigation Completed">Investigation Completed</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleToggleBroadcast}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      selectedCase.isBroadcasted ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {selectedCase.isBroadcasted ? "Public Broadcast Active ✅" : "Broadcast to Public Feed"}
                  </button>

                  <button
                    onClick={() => exportCaseToPDF(selectedCase)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Official PDF</span>
                  </button>
                </div>
              </div>

              {/* Assigned Police Officer Metadata Card */}
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                    <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Assigned Police Officer</span>
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300">
                    {selectedCase.assignmentStatus || (selectedCase.assignedOfficerName ? "Assigned" : "Unassigned")}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-slate-700 dark:text-slate-300">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Officer Name:</span>
                    <strong className="text-slate-900 dark:text-white">{selectedCase.assignedOfficerName || "Not Assigned"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Officer ID:</span>
                    <strong className="font-mono text-slate-900 dark:text-white">{selectedCase.assignedOfficerId || "N/A"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Assigned At:</span>
                    <strong className="text-slate-900 dark:text-white">
                      {selectedCase.assignedAt ? new Date(selectedCase.assignedAt).toLocaleString() : "N/A"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Modal Tabs */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 text-xs font-bold">
                <button
                  onClick={() => setModalTab("kyc")}
                  className={`pb-2 border-b-2 ${modalTab === "kyc" ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400" : "border-transparent text-slate-400"}`}
                >
                  Complainant KYC
                </button>
                <button
                  onClick={() => setModalTab("evidence")}
                  className={`pb-2 border-b-2 ${modalTab === "evidence" ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400" : "border-transparent text-slate-400"}`}
                >
                  Evidence Gallery
                </button>
                <button
                  onClick={() => setModalTab("timeline")}
                  className={`pb-2 border-b-2 ${modalTab === "timeline" ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400" : "border-transparent text-slate-400"}`}
                >
                  Investigation Timeline & Case Logs
                </button>
              </div>

              {/* Modal Content */}
              {modalTab === "kyc" && (
                <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                  <div>Complainant Name: <strong className="text-slate-900 dark:text-white">Rajesh Kumar</strong></div>
                  <div>Contact Phone: <strong className="text-slate-900 dark:text-white">+91 9876543210</strong></div>
                  <div>Residential Address: <strong className="text-slate-900 dark:text-white">12/A Civil Station Rd, Central Ward</strong></div>
                  <div>Incident Location: <strong className="text-slate-900 dark:text-white">{selectedCase.location}</strong></div>
                  <div>Narrative: <p className="text-slate-600 dark:text-slate-400 mt-1">{selectedCase.description}</p></div>
                </div>
              )}

              {modalTab === "evidence" && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400 space-y-2">
                  <FileText className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto" />
                  <p>Incident Photograph & Briefcase Invoice Attached</p>
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 font-mono">evidence_photo_20260809.jpg (1.4 MB)</span>
                </div>
              )}

              {modalTab === "timeline" && (
                <div className="space-y-4">
                  <form onSubmit={handleAddLogNote} className="flex gap-2">
                    <input
                      type="text"
                      value={newLogText}
                      onChange={(e) => setNewLogText(e.target.value)}
                      placeholder="Add official investigation note..."
                      className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">
                      Add Log
                    </button>
                  </form>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {/* Dynamic investigation timeline */}
                    {selectedCase.investigationTimeline && selectedCase.investigationTimeline.length > 0 && (
                      <div className="space-y-2 mb-3">
                        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Official Case Updates</div>
                        {selectedCase.investigationTimeline.map((item: any) => (
                          <div key={item.id} className="p-3 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-xs space-y-1">
                            <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[10px] font-medium">
                              <span className="font-bold text-blue-700 dark:text-blue-300">{item.officerName} ({item.officerId})</span>
                              <span>{new Date(item.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="text-slate-800 dark:text-slate-200">{item.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Static / general station logs */}
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Station Dispatch Logs</div>
                    {initialCaseLogs.map((log) => (
                      <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[10px]">
                          <span>{log.authorName}</span>
                          <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200">{log.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
