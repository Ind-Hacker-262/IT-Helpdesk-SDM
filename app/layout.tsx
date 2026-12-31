import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { AmbientBackdrop } from "@/components/glass/ambient-backdrop";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "SDM IT Helpdesk | Ticketing & Support System",
  description:
    "SDM QR-based IT helpdesk and ticket management platform developed by Darshan Rao.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <AmbientBackdrop />
        <div className="relative z-10">{children}</div>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
