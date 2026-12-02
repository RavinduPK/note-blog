import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberVault | Personal Cybersecurity Notes",
  description:
    "Calm personal workspace for cybersecurity notes, cheatsheets, and writeups.",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('cybervault_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#f7faf8] text-[#14281d] antialiased selection:bg-[#d7efe0] selection:text-[#103824] dark:bg-[#0b1410] dark:text-[#e5f0ea] dark:selection:bg-[#1f5c3e] dark:selection:text-[#ecfdf5]">
        {children}
      </body>
    </html>
  );
}
