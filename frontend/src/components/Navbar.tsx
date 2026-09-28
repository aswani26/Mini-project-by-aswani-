"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, UserPlus, Lock, Menu, X, LogOut, User as UserIcon } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

interface NavbarProps {
  currentUser?: { name?: string; role?: string; email?: string } | null;
}

export function Navbar({ currentUser: propUser }: NavbarProps) {
  const router = useRouter();
  const { user, profile, role, signOutUser, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const activeName = propUser?.name || profile?.name || user?.displayName || user?.email?.split("@")[0] || "User";
  const activeRole = propUser?.role || role || profile?.role || "citizen";
  const isLoggedIn = !!user;

  const handleSignOut = async () => {
    try {
      setIsLoggingOut(true);
      await signOutUser();
      toast.success("Signed out successfully.");
      router.push("/login");
    } catch (err: any) {
      toast.error(err?.message || "Failed to sign out.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full glass-card border-b border-slate-200 dark:border-slate-800 backdrop-blur-md bg-white/85 dark:bg-slate-950/85 transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Application Brand Logo & Name */}
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-red-700 via-rose-600 to-red-500 shadow-md shadow-red-500/20 group-hover:scale-105 transition-transform">
              <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div>
              <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white block leading-tight">
                Crime Reporting System
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                Online FIR & CSR Management
              </span>
            </div>
          </Link>

          {/* Desktop Navigation & Actions */}
          <div className="hidden md:flex items-center space-x-3">
            
            {/* Dark / Light Theme Toggle */}
            <ThemeToggle />

            {!loading && isLoggedIn ? (
              <div className="flex items-center space-x-3 pl-2 border-l border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-2 text-xs">
                  <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-950/80 flex items-center justify-center text-red-600 dark:text-red-400 font-bold">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="text-left leading-tight">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate max-w-[140px]">
                      {activeName}
                    </span>
                    <span className="text-[10px] text-red-600 dark:text-red-400 uppercase tracking-wider font-mono font-bold">
                      {activeRole}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleSignOut}
                  disabled={isLoggingOut}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 border border-slate-300 dark:border-slate-700 transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <>
                {/* Admin Button next to Register */}
                <Link
                  href="/admin/login"
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-all flex items-center space-x-1.5 shadow-sm"
                >
                  <Lock className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>Admin</span>
                </Link>

                {/* Register Button */}
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-md shadow-red-500/20 transition-all flex items-center space-x-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </Link>
              </>
            )}

          </div>

          {/* Mobile Drawer Toggle */}
          <div className="flex items-center space-x-2 md:hidden">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-6 space-y-3 animate-in fade-in">
          {isLoggedIn ? (
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-600 dark:text-red-400 font-bold">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{activeName}</div>
                  <div className="text-xs text-red-600 dark:text-red-400 font-mono font-bold uppercase">{activeRole}</div>
                </div>
              </div>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleSignOut();
                }}
                disabled={isLoggingOut}
                className="w-full text-center py-2.5 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 rounded-xl text-xs font-semibold border border-red-200 dark:border-red-900/60 flex items-center justify-center space-x-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 flex items-center justify-center space-x-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-red-500" />
                <span>Admin</span>
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 bg-red-600 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
