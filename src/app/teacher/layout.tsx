"use client";

import type { ReactNode } from "react";
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Users,
  ClipboardCheck,
  FileText,
  DollarSign,
  Video,
  MessageSquare,
  UserCircle,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "My Courses", href: "/teacher/courses", icon: BookOpen },
  { label: "Create Course", href: "/teacher/courses/create", icon: PlusCircle },
  { label: "Students", href: "/teacher/students", icon: Users },
  { label: "Quizzes & Question Bank", href: "/teacher/quizzes", icon: ClipboardCheck },
  { label: "Assignments", href: "/teacher/assignments", icon: FileText, badge: "5" },
  { label: "Live Classes", href: "/teacher/live-classes", icon: Video },
  { label: "Earnings & Payouts", href: "/teacher/earnings", icon: DollarSign },
  { label: "Messages", href: "/teacher/messages", icon: MessageSquare, badge: "3" },
  { label: "Profile", href: "/teacher/profile", icon: UserCircle },
];

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Instructor" userName="Saad Shamzz" accent="blue">
      {children}
    </DashboardShell>
  );
}
