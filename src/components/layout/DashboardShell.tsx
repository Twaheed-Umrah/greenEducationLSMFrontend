"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  UserCircle,
  Shield,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/AuthProvider";
import { useApiResource } from "@/lib/useApiResource";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
};

export function DashboardShell({
  children,
  navItems,
  roleLabel,
  roleScope,
  accent = "emerald",
}: {
  children: ReactNode;
  navItems: NavItem[];
  roleLabel: string;
  roleScope: "student" | "teacher" | "admin";
  accent?: "emerald" | "blue" | "violet";
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sessionActionError, setSessionActionError] = useState("");
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, loading, signOut, impersonating, endImpersonation } = useAuth();
  const unreadNotifications = useApiResource<{ unread: number }>(
    user ? "/notifications/unread-count/" : null,
    true,
    Boolean(user),
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(roleScope === "student" ? "/login/student" : roleScope === "teacher" ? "/login/teacher" : "/login/staff");
      return;
    }
    const isAdmin = ["admin", "super_admin", "sub_admin", "support", "staff"].includes(user.role);
    const isExpectedRole = roleScope === "student"
      ? user.role === "student"
      : roleScope === "teacher"
        ? user.role === "teacher"
        : isAdmin;
    if (!isExpectedRole) {
      router.replace(user.role === "student" ? "/student/dashboard" : user.role === "teacher" ? "/teacher/dashboard" : "/admin/dashboard");
    }
  }, [accent, loading, roleScope, router, user]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (loading || !user) {
    return <div className="min-h-screen bg-slate-50" aria-busy="true" />;
  }

  const accentActive =
    accent === "blue"
      ? "bg-blue-50 text-blue-700"
      : accent === "violet"
      ? "bg-violet-50 text-violet-700"
      : "bg-emerald-50 text-emerald-700";
  const accentDot =
    accent === "blue"
      ? "bg-blue-600"
      : accent === "violet"
      ? "bg-violet-600"
      : "bg-emerald-600";

  const Sidebar = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
        <Logo href={roleScope === "teacher" ? "/teacher/dashboard" : roleScope === "admin" ? "/admin/dashboard" : "/student/dashboard"} />
        <button className="lg:hidden text-slate-500" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/") && item.href.split("/").length > 2 ? pathname.startsWith(item.href) : pathname === item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`group flex items-center gap-3 rounded-none px-3 py-2.5 text-sm font-medium transition ${
                active ? accentActive : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${active ? "" : "text-slate-400 group-hover:text-slate-600"}`} />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className={`rounded-none px-2 py-0.5 text-[10px] font-semibold text-white ${accentDot}`}>{item.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-100 p-4">
        {roleScope === "student" && (
          <div className="mb-3 rounded-none bg-gradient-to-br from-emerald-600 to-teal-600 p-4 text-white">
            <p className="font-heading text-sm font-semibold">Keep Learning, Keep Growing</p>
            <p className="mt-1 text-xs text-emerald-50/90">Better skills. Brighter future.</p>
            <Link href="/courses" className="mt-3 inline-flex rounded-none bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30">
              Explore more
            </Link>
          </div>
        )}
        {sessionActionError && <p role="alert" className="mb-2 text-xs text-rose-700">{sessionActionError}</p>}
        {impersonating ? (
          <button type="button" onClick={() => { setSessionActionError(""); void endImpersonation().catch((reason: unknown) => setSessionActionError(reason instanceof Error ? reason.message : "Unable to end support session.")); }} className="flex w-full items-center gap-2 rounded-none bg-amber-50 px-3 py-2 text-left text-sm font-semibold text-amber-900 hover:bg-amber-100">
            <LogOut className="h-4 w-4" /> End support session
          </button>
        ) : (
          <button type="button" onClick={() => void signOut()} className="flex w-full items-center gap-2 rounded-none px-3 py-2 text-left text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-64">{Sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">{Sidebar}</div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-slate-200 text-slate-700 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Search for courses, lessons, or anything..."
              className="h-10 w-full rounded-none border border-slate-200 bg-slate-50 pl-9 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href={`/${roleScope}/notifications`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-none border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label={`Notifications${unreadNotifications.data?.unread ? `, ${unreadNotifications.data.unread} unread` : ""}`}>
              <Bell className="h-[18px] w-[18px]" />
              {Boolean(unreadNotifications.data?.unread) && <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">{unreadNotifications.data?.unread && unreadNotifications.data.unread > 99 ? "99+" : unreadNotifications.data?.unread}</span>}
            </Link>
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-none border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 hover:bg-slate-50"
              >
                <span className={`inline-flex h-7 w-7 items-center justify-center rounded-none text-xs font-bold text-white ${accentDot}`}>
                  {user.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold text-slate-800 leading-tight">{user.name}</span>
                  <span className="block text-[10px] text-slate-500 leading-tight">{roleLabel}</span>
                </span>
                <ChevronDown className={`hidden h-4 w-4 text-slate-400 transition sm:block ${profileOpen ? "rotate-180" : ""}`} />
              </button>

              {profileOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-56 border border-slate-200 bg-white py-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-3.5 py-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  {roleScope !== "admin" && (
                    <Link
                      href={`/${roleScope}/profile`}
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <UserCircle className="h-4 w-4 text-slate-400" /> My Profile
                    </Link>
                  )}
                  <Link
                    href={`/${roleScope}/security`}
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Shield className="h-4 w-4 text-slate-400" /> Security &amp; 2FA
                  </Link>
                  {roleScope === "admin" && (
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-4 w-4 text-slate-400" /> Settings
                    </Link>
                  )}
                  <Link
                    href={`/${roleScope}/notifications`}
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Bell className="h-4 w-4 text-slate-400" /> Notifications
                  </Link>
                  <div className="mt-1 border-t border-slate-100 pt-1">
                    {impersonating ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setSessionActionError("");
                          void endImpersonation().catch((reason: unknown) => setSessionActionError(reason instanceof Error ? reason.message : "Unable to end support session."));
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm font-semibold text-amber-800 hover:bg-amber-50"
                      >
                        <LogOut className="h-4 w-4" /> End support session
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          void signOut();
                        }}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
