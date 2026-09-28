"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // If the error is a harmless AbortError (e.g. cancelled fetch on navigation or Strict Mode remount), auto-reset
    if (
      error?.name === "AbortError" ||
      String(error?.message || "").toLowerCase().includes("aborted") ||
      String(error?.message || "").toLowerCase().includes("signal is aborted")
    ) {
      console.warn("Harmless AbortError caught by boundary, automatically resetting.");
      reset();
      return;
    }
    console.error("App error encountered:", error);
  }, [error, reset]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-slate-900 dark:text-slate-100">
      <div className="max-w-md w-full text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
        <div className="w-14 h-14 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Something went wrong</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          An unexpected error occurred while processing your request.
        </p>
        <div className="pt-2 flex items-center justify-center space-x-3">
          <button
            onClick={() => reset()}
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
