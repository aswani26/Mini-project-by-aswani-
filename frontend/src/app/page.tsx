"use client";

import Link from "next/link";
import { Shield, FileText, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      
      {/* Header / Navbar with Admin next to Register */}
      <Navbar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-16 sm:py-24 max-w-5xl mx-auto text-center w-full">
        
        {/* Government / Public Safety Badge */}
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold mb-8 shadow-sm">
          <ShieldCheck className="w-4 h-4 text-red-600 dark:text-red-400" />
          <span>Official Law Enforcement & Public Safety Portal</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight max-w-4xl">
          Crime Reporting Online FIR & CSR Management System
        </h1>

        {/* Short Professional Description */}
        <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed font-normal">
          Official digital portal for citizens and law enforcement authorities to file First Information Reports (FIR), Community Service Registers (CSR), and track active case progress securely.
        </p>

        {/* Primary Action Buttons (Identical Matching Sizing) */}
        <div className="mt-10 w-full max-w-lg flex flex-col sm:flex-row items-center justify-center gap-4">
          
          {/* 1. Report an Incident */}
          <Link
            href="/login"
            className="w-full sm:w-1/2 h-14 px-6 rounded-2xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-bold text-sm shadow-lg shadow-red-500/25 transition-all flex items-center justify-center space-x-2 group cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 group-hover:scale-110 transition-transform shrink-0" />
            <span>Report an Incident</span>
          </Link>

          {/* 2. Police Command Access */}
          <Link
            href="/police/login"
            className="w-full sm:w-1/2 h-14 px-6 rounded-2xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 active:scale-95 text-slate-900 dark:text-slate-100 font-bold text-sm border border-slate-300 dark:border-slate-700 transition-all flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <span>Police Command Access</span>
          </Link>

        </div>

        {/* System Role Quick Access Cards (Professional Executive Descriptions) */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full text-left">
          
          {/* 1. Citizen Portal */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-red-400 transition-colors">
            <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 font-bold">
              1
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Citizen Portal</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Secure public access point for citizens to lodge verified First Information Reports (FIR) and Community Service Registers (CSR), upload digital evidence media, and track real-time investigation milestones with automated case updates.
            </p>
          </div>

          {/* 2. Police Command */}
          <Link
            href="/police/login"
            className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-blue-500 hover:shadow-md transition-all group block cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold group-hover:scale-105 transition-transform">
              2
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Police Command
              </h3>
              <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 font-mono">
                Access &rarr;
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Operational command center for station officers to manage jurisdictional case queues, review uploaded evidence, record official investigation logs, broadcast safety alerts, and generate authenticated PDF case reports.
            </p>
          </Link>

          {/* 3. System Admin */}
          <Link
            href="/admin/login"
            className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-red-500 hover:shadow-md transition-all group block cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 font-bold group-hover:scale-105 transition-transform">
              3
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                System Admin
              </h3>
              <span className="text-[11px] font-bold text-red-600 dark:text-red-400 font-mono">
                Login &rarr;
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Master governance console providing centralized access control, law enforcement officer account provisioning, system-wide data auditing, and comprehensive security policy management across all jurisdictions.
            </p>
          </Link>

        </div>

      </main>

      {/* Footer */}
      <Footer />

    </div>
  );
}
