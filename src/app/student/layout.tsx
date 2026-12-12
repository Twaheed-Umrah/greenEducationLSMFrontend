"use client";

import type { ReactNode } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Video,
  FileText,
  Award,
  FolderOpen,
  Users,
  HelpCircle,
  CreditCard,
  ClipboardCheck,
  UserCircle,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Courses", href: "/student/courses", icon: BookOpen },
  { label: "Live Classes", href: "/student/live-classes", icon: Video },
  { label: "Assignments", href: "/student/assignments", icon: FileText, badge: "2" },
  { label: "Quizzes", href: "/student/quizzes", icon: ClipboardCheck },
  { label: "Certificates", href: "/student/certificates", icon: Award },
  { label: "Study Materials", href: "/student/progress", icon: FolderOpen },
  { label: "Payments", href: "/student/payments", icon: CreditCard },
  { label: "Community", href: "/student/community", icon: Users },
  { label: "Help & Support", href: "/student/support", icon: HelpCircle },
  { label: "Profile", href: "/student/profile", icon: UserCircle },
];

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Student" userName="Aman Khan" accent="emerald">
      {children}
    </DashboardShell>
  );
}
