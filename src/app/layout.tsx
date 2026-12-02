import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberVault | Personal Cybersecurity Notes",
  description:
    "Personal cybersecurity study notes, command cheatsheets, and CTF writeups.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
