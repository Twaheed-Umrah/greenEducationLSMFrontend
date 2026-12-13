"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type MenuItem = { label: string; url: string; children?: MenuItem[] };
type Menus = { header?: { items: MenuItem[] } };

function NavigationLink({ item, onClick }: { item: MenuItem; onClick?: () => void }) {
  const className = "rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800";
  if (!item.url) return <span className={className}>{item.label}</span>;
  if (/^(https:\/\/|mailto:|tel:)/i.test(item.url)) {
    return <a href={item.url} onClick={onClick} className={className}>{item.label}</a>;
  }
  return <Link href={item.url || "/"} onClick={onClick} className={className}>{item.label}</Link>;
}

function dashboardPath(role: string) {
  if (role === "student") return "/student/dashboard";
  if (role === "teacher") return "/teacher/dashboard";
  return "/admin/dashboard";
}

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: menus, loading: menuLoading, error: menuError } = useApiResource<Menus>("/cms/menus/", false);
  const { user, loading: authLoading, signOut } = useAuth();
  const items = menus?.header?.items ?? [];
  const defaultItems: MenuItem[] = [
    { label: "Home", url: "/" },
    { label: "Courses", url: "/courses" },
    { label: "Projects", url: "/projects" },
    { label: "About Us", url: "/about" },
    { label: "Contact", url: "/contact" },
    { label: "Bundles", url: "/bundles" },
    { label: "Blog", url: "/blog" },
  ].filter((defaultItem) => !items.some((item) => item.url === defaultItem.url));
  const navigationItems = items.length ? [...items, ...defaultItems] : defaultItems;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navigationItems.map((item) => {
              const active = pathname === item.url || (item.url !== "/" && pathname.startsWith(`${item.url}/`));
              return (
                <div key={`${item.label}-${item.url}`} className={`group relative ${active ? "[&>a]:text-emerald-800 [&>a]:bg-emerald-50" : ""}`}>
                  <NavigationLink item={item} />
                  {item.children?.length ? (
                    <div className="absolute left-0 top-full z-50 hidden min-w-40 rounded-md border border-slate-200 bg-white p-2 shadow-lg group-hover:block group-focus-within:block">
                      {item.children.map((child) => <NavigationLink key={`${child.label}-${child.url}`} item={child} />)}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/courses"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Search courses"
          >
            <Search className="h-4 w-4" />
          </Link>
          {!authLoading && (user ? (
            <>
              <Link href={dashboardPath(user.role)} className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                {user.name}
              </Link>
              <button type="button" onClick={() => void signOut()} className="rounded-md px-3 py-2 text-sm font-semibold text-slate-600 hover:text-emerald-800">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login/student" className="rounded-md px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Login</Link>
              <Link href="/register" className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800">Sign Up</Link>
            </>
          ))}
        </div>
        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {menuError && <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6 lg:px-8"><RequestNotice loading={false} error={menuError} /></div>}
      {open && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6" aria-label="Mobile navigation">
            {menuLoading && <p className="px-3 py-2 text-sm text-slate-500">Loading navigation...</p>}
            {navigationItems.map((item) => (
              <div key={`${item.label}-${item.url}`}>
                <NavigationLink item={item} onClick={() => setOpen(false)} />
                {item.children?.map((child) => (
                  <div key={`${child.label}-${child.url}`} className="pl-4">
                    <NavigationLink item={child} onClick={() => setOpen(false)} />
                  </div>
                ))}
              </div>
            ))}
            {!authLoading && (
              <div className="mt-2 grid gap-2 border-t border-slate-100 pt-3">
                {user ? (
                  <>
                    <Link href={dashboardPath(user.role)} onClick={() => setOpen(false)} className="rounded-md border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700">{user.name}</Link>
                    <button type="button" onClick={() => { setOpen(false); void signOut(); }} className="rounded-md px-4 py-2 text-center text-sm font-semibold text-slate-600">Log out</button>
                  </>
                ) : (
                  <>
                    <Link href="/login/student" onClick={() => setOpen(false)} className="rounded-md border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700">Login</Link>
                    <Link href="/register" onClick={() => setOpen(false)} className="rounded-md bg-emerald-700 px-4 py-2 text-center text-sm font-semibold text-white">Sign Up</Link>
                  </>
                )}
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
