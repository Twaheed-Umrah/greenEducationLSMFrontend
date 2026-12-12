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
  Shield,
  Heart,
  Bell,
  Trophy,
  Bookmark,
  Megaphone,
  ShoppingCart,
  Wallet,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Courses", href: "/student/courses", icon: BookOpen },
  { label: "Live Classes", href: "/student/live-classes", icon: Video },
  { label: "Assignments", href: "/student/assignments", icon: FileText },
  { label: "Quizzes", href: "/student/quizzes", icon: ClipboardCheck },
  { label: "Certificates", href: "/student/certificates", icon: Award },
  { label: "Study Materials", href: "/student/progress", icon: FolderOpen },
  { label: "Notes", href: "/student/notes", icon: FileText },
  { label: "Bookmarks", href: "/student/bookmarks", icon: Bookmark },
  { label: "Highlights", href: "/student/highlights", icon: Award },
  { label: "Announcements", href: "/student/announcements", icon: Megaphone },
  { label: "Payments", href: "/student/payments", icon: CreditCard },
  { label: "Cart", href: "/student/cart", icon: ShoppingCart },
  { label: "Wallet", href: "/student/wallet", icon: Wallet },
  { label: "Community", href: "/student/community", icon: Users },
  { label: "Help & Support", href: "/student/support", icon: HelpCircle },
  { label: "Profile", href: "/student/profile", icon: UserCircle },
  { label: "Security & Privacy", href: "/student/security", icon: Shield },
  { label: "Wishlist", href: "/student/wishlist", icon: Heart },
  { label: "Notifications", href: "/student/notifications", icon: Bell },
  { label: "Achievements", href: "/student/achievements", icon: Trophy },
];

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Student" roleScope="student" accent="emerald">
      {children}
    </DashboardShell>
  );
}
