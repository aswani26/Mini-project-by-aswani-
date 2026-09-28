import Link from "next/link";
import { Shield } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 py-8 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-blue-600 text-white">
            <Shield className="w-4 h-4" />
          </div>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Crime Reporting Online FIR & CSR Management System
          </span>
        </div>

        <div className="text-center sm:text-right text-slate-500 dark:text-slate-500">
          &copy; {new Date().getFullYear()} MCA Public Safety Portal. All rights reserved.
        </div>

      </div>
    </footer>
  );
}
