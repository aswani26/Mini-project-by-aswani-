"use client";

import { useState } from "react";
import { Search, X, CheckCircle, Clock, ShieldCheck, AlertCircle } from "lucide-react";
import { initialComplaints, initialIncidents } from "../lib/mockStore";
import { exportCaseToPDF } from "../lib/pdfExport";

import { formatCaseId } from "../lib/complaintStore";

interface FIRLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FIRLookupModal({ isOpen, onClose }: FIRLookupModalProps) {
  const [firQuery, setFirQuery] = useState("");
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [searched, setSearched] = useState(false);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firQuery.trim()) return;

    const trimmed = firQuery.trim().toUpperCase();
    const foundIncident = initialIncidents.find(
      (inc) => inc.firNumber.toUpperCase() === trimmed || inc.id.toUpperCase() === trimmed
    );
    const foundComplaint = initialComplaints.find(
      (c) => c.title.toUpperCase().includes(trimmed) || c.id.toUpperCase() === trimmed || formatCaseId(c).toUpperCase() === trimmed
    );

    if (foundIncident || foundComplaint) {
      setSearchResult({
        incident: foundIncident || {
          firNumber: trimmed,
          incidentDate: "2026-08-09",
          incidentTime: "21:30",
          location: foundComplaint?.location || "Central Jurisdiction",
          policeStation: "Central Town Police Station",
          district: "Central",
          state: "Kerala",
          description: foundComplaint?.description || "Incident under investigation",
          category: foundComplaint?.category || "General",
        },
        complaint: foundComplaint || {
          status: "Investigating",
          assignedOfficerName: "Insp. Vikram Sharma",
          isVerified: true,
        },
      });
    } else {
      setSearchResult(null);
    }
    setSearched(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-xl glass-card rounded-2xl p-6 border border-slate-700 shadow-2xl space-y-6">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <Search className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-bold text-white">Track Complaint / FIR Status</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Form */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={firQuery}
            onChange={(e) => setFirQuery(e.target.value)}
            placeholder="Enter FIR Number (e.g. FIR-2026-A8F2-9012)"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl transition-all shadow-md"
          >
            Track Case
          </button>
        </form>

        {/* Results Screen */}
        {searched && (
          <div>
            {searchResult ? (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-blue-400 font-bold">
                      {searchResult.incident.firNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-950 text-amber-300 border border-amber-800">
                      {searchResult.complaint.status}
                    </span>
                  </div>
                  
                  <h4 className="text-sm font-bold text-white">{searchResult.incident.category}</h4>
                  <p className="text-xs text-slate-400">{searchResult.incident.description}</p>
                  
                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-300 border-t border-slate-800">
                    <div>Station: <strong className="text-slate-100">{searchResult.incident.policeStation}</strong></div>
                    <div>Officer: <strong className="text-slate-100">{searchResult.complaint.assignedOfficerName || "Assigned"}</strong></div>
                  </div>
                </div>

                {/* Progress Timeline Stepper */}
                <div className="py-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-3">Investigation Timeline</span>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-300 relative">
                    <div className="flex flex-col items-center z-10">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">✓</div>
                      <span className="mt-1 text-[10px]">Submitted</span>
                    </div>
                    <div className="flex-1 h-1 bg-emerald-600 -mt-3" />
                    <div className="flex flex-col items-center z-10">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">✓</div>
                      <span className="mt-1 text-[10px]">Verified</span>
                    </div>
                    <div className="flex-1 h-1 bg-blue-600 -mt-3" />
                    <div className="flex flex-col items-center z-10">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">3</div>
                      <span className="mt-1 text-[10px] text-blue-400 font-bold">Investigating</span>
                    </div>
                    <div className="flex-1 h-1 bg-slate-800 -mt-3" />
                    <div className="flex flex-col items-center z-10 opacity-50">
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold">4</div>
                      <span className="mt-1 text-[10px]">Resolved</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => exportCaseToPDF(searchResult.incident, searchResult.complaint)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 text-xs font-semibold rounded-lg border border-slate-700 transition-colors"
                  >
                    Download Official PDF Report
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 space-y-2 bg-slate-900/60 rounded-xl border border-slate-800">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-200">No FIR record found matching "{firQuery}"</p>
                <p className="text-xs text-slate-500">Please double-check the FIR reference code or contact your jurisdiction police station.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
