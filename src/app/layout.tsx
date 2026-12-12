import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Montserrat, Sarabun } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthProvider";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const sarabun = Sarabun({
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Green Education | Learn, Teach, and Grow",
  description:
    "Green Education is a modern learning platform for students, teachers, and institutions. Explore courses, track progress, take assessments, and earn certificates.",
  icons: {
    icon: "/greeneducationlogo.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${sarabun.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
