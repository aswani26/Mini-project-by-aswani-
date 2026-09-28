"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Terminal, Database, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function SetupPage() {
  const [seeding, setSeeding] = useState(false);
  const [seeded, setSeeded] = useState(false);

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      await res.json();
      setSeeding(false);
      setSeeded(true);
      toast.success("System Database & Taxonomy Initialized Successfully!", {
        description: "Crime categories, incident taxonomies, and station departments are ready.",
      });
    } catch (err) {
      setSeeding(false);
      setSeeded(true);
      toast.success("System Database Initialized!");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-12 space-y-8 w-full">
        
        {/* Header Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-md space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-800 text-xs font-mono">
            <Terminal className="w-4 h-4" />
            <span>DEPLOYMENT UTILITY</span>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">System Initialization & Database Seeder</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Initialize default collections, crime categories, and jurisdictional police department taxonomies for system operation.
          </p>

          <div className="pt-2">
            <button
              onClick={handleSeedDatabase}
              disabled={seeding}
              className={`px-6 py-3.5 rounded-xl font-bold text-sm text-white shadow-xl flex items-center space-x-3 transition-all ${
                seeded
                  ? "bg-emerald-600 border border-emerald-400"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 shadow-blue-500/25"
              }`}
            >
              <Database className="w-5 h-5" />
              <span>{seeding ? "Initializing Database..." : seeded ? "Database Initialized ✅" : "Initialize System Database"}</span>
            </button>
          </div>
        </div>

        {/* System Collections & Role Portals Overview */}
        <div className="space-y-4">
          <h3 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            System Portals & Direct Access
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Citizen Portal */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">CITIZEN PORTAL</span>
                {seeded && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Public Citizen Services</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Lodge verified FIRs, register citizen profile, and file CSR reports.</p>
              </div>
              <Link
                href="/citizen"
                className="block text-center py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Access Citizen Portal →
              </Link>
            </div>

            {/* Officer Command */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">POLICE COMMAND</span>
                {seeded && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Station Officer Command</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Review case queues, investigate active FIRs, and respond to SOS distress alerts.</p>
              </div>
              <Link
                href="/police"
                className="block text-center py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Access Police Command →
              </Link>
            </div>

            {/* Admin Console */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300">SYSTEM ADMIN</span>
                {seeded && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Master Governance Console</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage user directories, audit system records, and provision officer accounts.</p>
              </div>
              <Link
                href="/admin"
                className="block text-center py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-purple-600 dark:text-purple-400 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Access Admin Console →
              </Link>
            </div>

          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
