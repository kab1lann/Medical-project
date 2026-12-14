import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MedTrust AI | Secure Image Authentication & Diagnostic Decision Support",
  description: "Enterprise-grade medical platform that detects scan manipulation (ELA/Noise), diagnoses chest/brain/lung conditions, visualizes activations (Grad-CAM), and logs tamper-proof report hashes on blockchain.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0B1220] text-[#F8FAFC]">{children}</body>
    </html>
  );
}
