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
  Newspaper,
  Settings,
  LifeBuoy,
  MailPlus,
  Tags,
  Shapes,
  PackageOpen,
  MessageSquareText,
  KeyRound,
  Bell,
  ClipboardCheck,
  Megaphone,
  Send,
  FileCog,
  ShoppingBag,
  Wallet,
  RefreshCw,
  ReceiptText,
  FileWarning,
  CalendarClock,
  Activity,
  ShieldCheck,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Teachers", href: "/admin/teachers", icon: GraduationCap },
  { label: "Teacher Invitations", href: "/admin/teachers/invitations", icon: MailPlus },
  { label: "Courses", href: "/admin/courses", icon: BookOpen },
  { label: "Categories", href: "/admin/catalog/categories", icon: Shapes },
  { label: "Tags", href: "/admin/catalog/tags", icon: Tags },
  { label: "Bundles & Paths", href: "/admin/catalog/bundles", icon: PackageOpen },
  { label: "Review Moderation", href: "/admin/catalog/reviews", icon: MessageSquareText },
  { label: "Roles", href: "/admin/roles", icon: KeyRound },
  { label: "Permissions", href: "/admin/permissions", icon: KeyRound },
  { label: "Notifications", href: "/admin/notifications", icon: Bell },
  { label: "Platform Announcements", href: "/admin/communications/announcements", icon: Megaphone },
  { label: "Broadcasts", href: "/admin/communications/broadcasts", icon: Send },
  { label: "Notification Templates", href: "/admin/communications/templates", icon: FileCog },
  { label: "Badge Administration", href: "/admin/communications/badges", icon: Award },
  { label: "Question Moderation", href: "/admin/assessments/questions", icon: ClipboardCheck },
  { label: "Quiz Inventory", href: "/admin/assessments/quizzes", icon: ClipboardCheck },
  { label: "Assignment Inventory", href: "/admin/assessments/assignments", icon: ClipboardCheck },
  { label: "Quiz Attempts", href: "/admin/assessments/attempts", icon: ClipboardCheck },
  { label: "Assignment Submissions", href: "/admin/assessments/submissions", icon: ClipboardCheck },
  { label: "Enrollments", href: "/admin/enrollments", icon: UserCheck },
  { label: "Payments & Finance", href: "/admin/payments", icon: CreditCard },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Coupons & Offers", href: "/admin/coupons", icon: Tags },
  { label: "Payout Administration", href: "/admin/payouts", icon: Wallet },
  { label: "Refund Operations", href: "/admin/refunds/create", icon: FileWarning },
  { label: "Accounting Ledger", href: "/admin/ledger", icon: ReceiptText },
  { label: "Webhook Events", href: "/admin/webhook-events", icon: Settings },
  { label: "Reconciliation", href: "/admin/reconciliation", icon: RefreshCw },
  { label: "Certificates", href: "/admin/certificates", icon: Award },
  { label: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
  { label: "Scheduled Reports", href: "/admin/reports/scheduled", icon: CalendarClock },
  { label: "Content studio", href: "/admin/cms", icon: Newspaper },
  { label: "Support Tickets", href: "/admin/support", icon: LifeBuoy },
  { label: "Settings", href: "/admin/settings", icon: Settings },
  { label: "Security & 2FA", href: "/admin/security", icon: ShieldCheck },
  { label: "Maintenance Mode", href: "/admin/operations/maintenance", icon: Settings },
  { label: "Outbound Webhooks", href: "/admin/operations/webhooks", icon: Send },
  { label: "Integration API Keys", href: "/admin/operations/api-keys", icon: KeyRound },
  { label: "Audit Logs", href: "/admin/operations/audit-logs", icon: FileCog },
  { label: "System Health", href: "/admin/operations/health", icon: Activity },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell navItems={navItems} roleLabel="Administrator" roleScope="admin" accent="emerald">
      {children}
    </DashboardShell>
  );
}
