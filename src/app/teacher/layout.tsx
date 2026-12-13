"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Star,
  PlusCircle,
  Users,
  ClipboardCheck,
  FileText,
  DollarSign,
  Video,
  MessageSquare,
  UserCircle,
  Shield,
  Bell,
  Megaphone,
  BarChart3,
  MessageSquareText,
  Award,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "My Courses", href: "/teacher/courses", icon: BookOpen },
  { label: "Course Reviews", href: "/teacher/reviews", icon: Star },
  { label: "Create Course", href: "/teacher/courses/create", icon: PlusCircle },
  { label: "Students", href: "/teacher/students", icon: Users },
  { label: "Course Announcements", href: "/teacher/announcements", icon: Megaphone },
  { label: "Quizzes", href: "/teacher/quizzes", icon: ClipboardCheck },
  { label: "Question Bank", href: "/teacher/questions", icon: ClipboardCheck },
  { label: "Grading Queue", href: "/teacher/grading-queue", icon: ClipboardCheck },
  { label: "Assignments", href: "/teacher/assignments", icon: FileText },
  { label: "Live Classes", href: "/teacher/live-classes", icon: Video },
  { label: "Earnings & Payouts", href: "/teacher/earnings", icon: DollarSign },
  { label: "Certificates", href: "/teacher/certificates", icon: Award },
  { label: "Course Reports", href: "/teacher/reports", icon: BarChart3 },
  { label: "Community Reports", href: "/teacher/community-reports", icon: MessageSquareText },
  { label: "Course Discussions", href: "/teacher/community", icon: MessageSquareText },
  { label: "Messages", href: "/teacher/messages", icon: MessageSquare },
  { label: "Profile", href: "/teacher/profile", icon: UserCircle },
  { label: "Security & Privacy", href: "/teacher/security", icon: Shield },
  { label: "Notifications", href: "/teacher/notifications", icon: Bell },
];

export default function TeacherLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/teacher/accept-invite") return children;
  return (
    <DashboardShell navItems={navItems} roleLabel="Instructor" roleScope="teacher" accent="blue">
      {children}
    </DashboardShell>
  );
}
