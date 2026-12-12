"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Users, GraduationCap, BookOpen, DollarSign, ArrowUpRight, CreditCard, Award, LifeBuoy, CheckCircle2, Clock } from "lucide-react";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type AdminDashboardData = {
  users: { students: number; teachers: number; new_month: number };
  courses: { total: number; published: number; pending: number };
  pending: { courses: number; teachers: number; tickets: number; refunds?: number; payouts?: number };
  revenue?: { month: string; orders: number };
  trends: { enrollments: { date: string; count: number }[] };
  top_courses: { id: number; title: string; enrollments: number }[];
};

export default function AdminDashboardPage() {
  const { data, loading, error } = useApiResource<AdminDashboardData>("/admin/dashboard/");
  const revenue = useMemo(() => (data?.trends.enrollments ?? []).slice(-7), [data]);
  const maxEnrollment = Math.max(1, ...revenue.map((day) => day.count));
  const kpis = data ? [
    { label: "Total Students", value: data.users.students.toLocaleString(), change: `${data.users.new_month} new this month`, icon: Users, color: "text-emerald-600 bg-emerald-50" },
    { label: "Total Teachers", value: data.users.teachers.toLocaleString(), change: `${data.pending.teachers} pending approval`, icon: GraduationCap, color: "text-blue-600 bg-blue-50" },
    { label: "Published Courses", value: data.courses.published.toLocaleString(), change: `${data.pending.courses} awaiting review`, icon: BookOpen, color: "text-violet-600 bg-violet-50" },
    { label: "Revenue (This Month)", value: data.revenue ? `₹${Number(data.revenue.month).toLocaleString()}` : "Restricted", change: `${data.revenue?.orders ?? 0} paid orders`, icon: DollarSign, color: "text-amber-600 bg-amber-50" },
  ] : [];
  const pendingActions = data ? [
    { label: "Courses awaiting approval", count: data.pending.courses, href: "/admin/courses", icon: Clock },
    { label: "Teacher applications", count: data.pending.teachers, href: "/admin/teachers", icon: GraduationCap },
    { label: "Refund requests", count: data.pending.refunds ?? 0, href: "/admin/payments", icon: CreditCard },
    { label: "Open support tickets", count: data.pending.tickets, href: "/admin/support", icon: LifeBuoy },
  ] : [];

  return (
    <div className="space-y-6">
      <section className="rounded-none border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-fuchsia-50 p-6 sm:p-8">
        <p className="inline-flex rounded-none bg-white px-3 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">Platform Overview</p>
        <h1 className="mt-3 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">Admin Dashboard</h1>
        <p className="mt-1 max-w-2xl text-slate-600">Monitor platform performance, manage users and content, and keep Green Education running smoothly.</p>
        <div className="mt-4"><RequestNotice loading={loading} error={error} /></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => { const Icon = k.icon; return (
            <div key={k.label} className="rounded-none border border-white/70 bg-white/80 p-4 shadow-sm">
              <div className="flex items-center justify-between"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-none ${k.color}`}><Icon className="h-5 w-5" /></span><ArrowUpRight className="h-4 w-4 text-slate-400" /></div>
              <p className="mt-3 text-xs text-slate-500">{k.label}</p>
              <p className="font-heading text-xl font-bold text-slate-900">{k.value}</p>
              <p className="text-xs text-emerald-600">{k.change}</p>
            </div>
          );})}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-slate-900">Enrollment Trend</h2><span className="text-sm text-slate-500">Last 7 days</span></div>
            <div className="mt-6 flex h-48 items-end justify-between gap-3">
              {revenue.map((day) => (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end rounded-none bg-slate-100"><div className="w-full rounded-none bg-violet-500" style={{ height: `${(day.count / maxEnrollment) * 100}%` }} /></div>
                  <span className="text-[10px] text-slate-500">{new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" })}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-slate-900">Recent Activity</h2><Link href="/admin/reports" className="text-sm font-semibold text-violet-700">View reports</Link></div>
            <ul className="mt-4 space-y-4">
              <li className="flex items-start gap-3"><span className="mt-0.5 inline-flex h-8 w-8 flex-none items-center justify-center rounded-none bg-slate-100 text-slate-600"><CheckCircle2 className="h-4 w-4" /></span><div><p className="text-sm text-slate-800">{data?.users.new_month ?? 0} new users joined this month</p><p className="text-xs text-slate-500">Live platform metrics</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 inline-flex h-8 w-8 flex-none items-center justify-center rounded-none bg-slate-100 text-slate-600"><BookOpen className="h-4 w-4" /></span><div><p className="text-sm text-slate-800">{data?.courses.total ?? 0} courses in the catalogue</p><p className="text-xs text-slate-500">{data?.courses.published ?? 0} currently published</p></div></li>
            </ul>
          </section>
        </div>
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-base font-bold text-slate-900">Pending Actions</h2>
            <div className="mt-4 space-y-3">
              {pendingActions.map((p) => { const Icon = p.icon; return (
                <Link key={p.label} href={p.href} className="flex items-center justify-between rounded-none border border-slate-100 p-3 hover:border-violet-200 hover:bg-violet-50/30">
                  <div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-violet-50 text-violet-700"><Icon className="h-4 w-4" /></span><span className="text-sm font-medium text-slate-700">{p.label}</span></div>
                  <span className="rounded-none bg-violet-600 px-2 py-0.5 text-xs font-semibold text-white">{p.count}</span>
                </Link>
              );})}
            </div>
          </section>
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-base font-bold text-slate-900">Top Courses</h2>
            <div className="mt-4 space-y-3">
              {[
                ...(data?.top_courses ?? []),
              ].map((c, i) => (
                <div key={c.id} className="flex items-center gap-3"><span className="inline-flex h-7 w-7 items-center justify-center rounded-none bg-slate-100 text-xs font-bold text-slate-600">{i + 1}</span><div className="flex-1"><p className="text-sm font-medium text-slate-800">{c.title}</p><p className="text-xs text-slate-500">{c.enrollments} enrollments</p></div></div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
