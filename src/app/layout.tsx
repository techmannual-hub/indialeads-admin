import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "IndiaLeads Admin",
  description: "Super Admin Panel",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans antialiased">
        {children}
        <Toaster position="top-right" toastOptions={{ style: { background: "hsl(220 18% 9%)", border: "1px solid hsl(220 15% 16%)", color: "hsl(220 15% 92%)", fontSize: "13px" } }} />
      </body>
    </html>
  );
}
