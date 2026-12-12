"use client";

import Link from "next/link";
import { BookOpen, Users, DollarSign, Star, ArrowUpRight, ClipboardCheck, FileText } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { useAuth } from "@/lib/AuthProvider";

type TeacherDashboard = {
  courses: { total: number; published: number; draft: number; pending: number };
  students: { students: number; enrollments: number; new_30d: number; completed: number };
  rating: { average: number; count: number };
  earnings: { available: string; pending: string; paid: string };
  pending_grading: { quiz_attempts: number; assignments: number };
  enrollment_trend: { date: string; count: number }[];
  recent_reviews_unanswered: number;
};
type Course = { id: number; title: string; status: string; enrolled_count: number; rating_avg: string; price: string };

const money = (value: string | undefined) => value === undefined ? "—" : `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function TeacherDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error } = useApiResource<TeacherDashboard>("/teacher/dashboard/");
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(coursesResource.data ?? []);
  const stats = [
    { label: "Total Courses", value: data?.courses.total, change: `${data?.courses.published ?? 0} published`, icon: BookOpen, color: "text-blue-600 bg-blue-50" },
    { label: "Total Students", value: data?.students.students, change: `+${data?.students.new_30d ?? 0} in 30 days`, icon: Users, color: "text-emerald-600 bg-emerald-50" },
    { label: "Available Earnings", value: money(data?.earnings.available), change: `${money(data?.earnings.pending)} pending`, icon: DollarSign, color: "text-violet-600 bg-violet-50" },
    { label: "Average Rating", value: data?.rating.average ?? "—", change: `${data?.rating.count ?? 0} reviews`, icon: Star, color: "text-amber-600 bg-amber-50" },
  ];
  const tasks = [
    { label: "Submissions to grade", count: data?.pending_grading.assignments, href: "/teacher/assignments", icon: FileText },
    { label: "Quiz attempts to grade", count: data?.pending_grading.quiz_attempts, href: "/teacher/quizzes", icon: ClipboardCheck },
    { label: "Courses awaiting approval", count: data?.courses.pending, href: "/teacher/courses", icon: BookOpen },
    { label: "Unanswered reviews", count: data?.recent_reviews_unanswered, href: "/teacher/courses", icon: Star },
  ];
  const trend = data?.enrollment_trend ?? [];
  const maxTrend = Math.max(1, ...trend.map((item) => item.count));

  return (
    <div className="space-y-6">
      <section className="rounded-none border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-sky-50 p-6 sm:p-8">
        <p className="inline-flex rounded-none bg-white px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">Instructor Dashboard</p>
        <h1 className="mt-3 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">Welcome back{user?.name ? `, ${user.name}` : ""}</h1>
        <p className="mt-1 max-w-2xl text-slate-600">Manage your courses, engage with students, track earnings, and grow your teaching impact.</p>
        <RequestNotice loading={loading} error={error} />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return <div key={stat.label} className="rounded-none border border-white/70 bg-white/80 p-4 shadow-sm"><div className="flex items-center justify-between"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-none ${stat.color}`}><Icon className="h-5 w-5" /></span><ArrowUpRight className="h-4 w-4 text-slate-400" /></div><p className="mt-3 text-xs text-slate-500">{stat.label}</p><p className="font-heading text-xl font-bold text-slate-900">{stat.value ?? "—"}</p><p className="text-xs text-emerald-600">{stat.change}</p></div>;
          })}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-slate-900">My Courses</h2><Link href="/teacher/courses" className="text-sm font-semibold text-blue-700">View all</Link></div>
          <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
          <div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm">
            <thead className="text-slate-500"><tr><th className="py-2 pr-4 font-medium">Course</th><th className="py-2 pr-4 font-medium">Status</th><th className="py-2 pr-4 font-medium">Students</th><th className="py-2 font-medium">Rating</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{courses.slice(0, 6).map((course) => <tr key={course.id}><td className="py-3 pr-4 font-medium text-slate-900">{course.title}</td><td className="py-3 pr-4 text-slate-600">{course.status.replaceAll("_", " ")}</td><td className="py-3 pr-4 text-slate-600">{course.enrolled_count}</td><td className="py-3 text-slate-600">{course.rating_avg}</td></tr>)}
              {courses.length === 0 && !coursesResource.loading && !coursesResource.error && <tr><td colSpan={4} className="py-6 text-center text-slate-500">No courses are available.</td></tr>}
            </tbody>
          </table></div>
          <h3 className="mt-6 font-heading text-base font-bold text-slate-900">Enrollments over the last 30 days</h3>
          <div className="mt-4 flex h-36 items-end gap-1">{trend.map((item) => <div key={item.date} title={`${item.date}: ${item.count}`} className="flex-1 bg-blue-500" style={{ height: `${Math.max(3, (item.count / maxTrend) * 100)}%` }} />)}</div>
          {!loading && trend.length === 0 && <p className="mt-2 text-sm text-slate-500">No enrollment activity in this period.</p>}
        </section>
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-base font-bold text-slate-900">Pending Tasks</h2>
            <div className="mt-4 space-y-3">{tasks.map((task) => {
              const Icon = task.icon;
              return <Link key={task.label} href={task.href} className="flex items-center justify-between rounded-none border border-slate-100 p-3 hover:border-blue-200 hover:bg-blue-50/30"><div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-blue-50 text-blue-700"><Icon className="h-4 w-4" /></span><span className="text-sm font-medium text-slate-700">{task.label}</span></div><span className="rounded-none bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">{task.count ?? "—"}</span></Link>;
            })}</div>
          </section>
          <section className="rounded-none border border-slate-200 bg-white p-5"><h2 className="font-heading text-base font-bold text-slate-900">Earnings</h2><p className="mt-3 text-sm text-slate-600">Paid: {money(data?.earnings.paid)}</p><Link href="/teacher/earnings" className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline">View earnings and payouts</Link></section>
        </div>
      </div>
    </div>
  );
}
