"use client";

import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  UserCheck,
  CreditCard,
  Award,
  BarChart3,
  Settings,
  LifeBuoy,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Teachers", href: "/admin/teachers", icon: GraduationCap, badge: "4" },
  { label: "Courses", href: "/admin/courses", icon: BookOpen, badge: "2" },
  { label: "Enrollments", href: "/admin/enrollments", icon: UserCheck },
  { label: "Payments & Finance", href: "/admin/payments", icon: CreditCard },
  { label: "Certificates", href: "/admin/certificates", icon: Award },
  { label: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
  { label: "Support Tickets", href: "/admin/support", icon: LifeBuoy },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Administrator" userName="Admin User" accent="violet">
      {children}
    </DashboardShell>
  );
}
