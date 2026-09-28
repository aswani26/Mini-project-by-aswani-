"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalErrorRoot({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (
      error?.name === "AbortError" ||
      String(error?.message || "").toLowerCase().includes("aborted") ||
      String(error?.message || "").toLowerCase().includes("signal is aborted")
    ) {
      console.warn("Global harmless AbortError, automatically resetting boundary.");
      reset();
    }
  }, [error, reset]);
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-slate-950 p-6 text-white antialiased">
        <div className="max-w-md w-full text-center bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
          <div className="w-14 h-14 bg-red-950/50 text-red-500 rounded-2xl flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white">Application Root Error</h1>
          <p className="text-xs text-slate-400">
            A critical rendering error was encountered in the application root.
          </p>
          <div className="pt-2 flex items-center justify-center space-x-3">
            <button
              onClick={() => reset()}
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
