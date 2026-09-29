import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crime Assist - Real-Time Emergency Response & Police Management Platform",
  description: "Next-generation public safety portal connecting citizens, police command centers, and emergency responders with instant FIR filing, live GPS SOS, interactive safety heatmaps, and official PDF case reports.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function isAbortError(err) {
                  if (!err) return false;
                  var str = String(err.message || err.stack || err || '').toLowerCase();
                  var name = String(err.name || '').toLowerCase();
                  return name === 'aborterror' || str.includes('signal is aborted') || str.includes('aborted');
                }
                window.addEventListener('unhandledrejection', function(event) {
                  if (isAbortError(event.reason)) {
                    event.preventDefault();
                    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                  }
                }, true);
                window.addEventListener('error', function(event) {
                  if (isAbortError(event.error) || (event.message && isAbortError({ message: event.message }))) {
                    event.preventDefault();
                    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                  }
                }, true);
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-red-600 selection:text-white relative">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <AuthProvider>
            {children}
            <Toaster richColors position="top-right" />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
