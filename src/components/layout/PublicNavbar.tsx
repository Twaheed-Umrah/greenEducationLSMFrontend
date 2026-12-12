"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { navLinks } from "@/lib/data";

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-none px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "text-emerald-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/courses"
            className="inline-flex h-9 w-9 items-center justify-center rounded-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Search courses"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/login/student"
            className="rounded-none px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Sign Up
          </Link>
        </div>
        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-slate-200 text-slate-700 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-none px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 grid gap-2 border-t border-slate-100 pt-3">
              <Link href="/login/student" onClick={() => setOpen(false)} className="rounded-none border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700">Login</Link>
              <Link href="/register" onClick={() => setOpen(false)} className="rounded-none bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white">Student Sign Up</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
