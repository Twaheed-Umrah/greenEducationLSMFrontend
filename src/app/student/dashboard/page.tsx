"use client";

import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Award,
  Flame,
  FileText,
  Download,
  MessageCircle,
  PlayCircle,
  Bell,
} from "lucide-react";
import { courseImages } from "@/lib/data";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type StudentDashboardData = {
  welcome: { name: string; has_courses: boolean };
  stats: { enrolled: number; completed_courses: number; certificates: number; learning_hours: number };
  streak: { current: number };
  enrolled_courses: { enrollment_id: number; course_id: number; slug: string; title: string; status: string; progress_percent: string }[];
  upcoming_live_classes: { id: number; title: string; course_id: number; start_at: string; duration_minutes: number }[];
  announcements: { id: number; title: string; course_id: number | null; is_pinned: boolean; created_at: string }[];
  daily_goal: { minutes: number; today_minutes: number; met: boolean };
};

function VideoIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect x="2" y="4" width="14" height="16" rx="2"/><path d="m16 8 6-3v14l-6-3z"/></svg>
  );
}

export default function StudentDashboardPage() {
  const { data, loading, error } = useApiResource<StudentDashboardData>("/student/dashboard/");
  const stats = [
    { label: "Enrolled Courses", value: data?.stats.enrolled ?? 0, icon: BookOpen, color: "text-emerald-600 bg-emerald-50" },
    { label: "Completed Courses", value: data?.stats.completed_courses ?? 0, icon: CheckCircle2, color: "text-blue-600 bg-blue-50" },
    { label: "Certificates", value: data?.stats.certificates ?? 0, icon: Award, color: "text-amber-600 bg-amber-50" },
    { label: "Learning Streak", value: `${data?.streak.current ?? 0} days`, icon: Flame, color: "text-rose-600 bg-rose-50" },
  ];
  const studentCourses = data?.enrolled_courses.slice(0, 3) ?? [];
  const upcomingClasses = data?.upcoming_live_classes ?? [];
  const announcements = data?.announcements ?? [];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-none border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-200/30 blur-2xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-none bg-white/80 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Welcome back 👋</p>
            <h1 className="mt-3 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">{data?.welcome.name ?? "Welcome"}!</h1>
            <p className="mt-1 max-w-xl text-slate-600">Continue your learning journey and build a brighter future with Green Education.</p>
            <div className="mt-3"><RequestNotice loading={loading} error={error} /></div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="rounded-none border border-white/70 bg-white/80 p-3 shadow-sm backdrop-blur">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex h-8 w-8 items-center justify-center rounded-none ${s.color}`}><Icon className="h-4 w-4" /></span>
                      <div>
                        <p className="text-[11px] text-slate-500">{s.label}</p>
                        <p className="font-heading text-sm font-bold text-slate-900">{s.value}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hidden lg:block">
            <img src="https://images.pexels.com/photos/37476297/pexels-photo-37476297.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200" alt="Learning" className="h-44 w-64 rounded-none object-cover shadow-md ring-4 ring-white" />
            <div className="mt-2 text-right font-heading text-sm font-semibold text-emerald-700">Small Steps,<br/>Big Goals</div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* My Courses */}
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900">My Courses</h2>
              <Link href="/student/courses" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">View All</Link>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {studentCourses.map((c) => (
                <div key={c.enrollment_id} className="overflow-hidden rounded-none border border-slate-200">
                  <img src={courseImages.classroom} alt={c.title} className="h-32 w-full object-cover" />
                  <div className="p-4">
                    <h3 className="font-heading text-sm font-semibold text-slate-900 line-clamp-1">{c.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">Continue your course and keep your learning progress up to date.</p>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-500"><span>Progress</span><span className="font-semibold text-slate-700">{Number(c.progress_percent)}%</span></div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${Number(c.progress_percent)}%` }} /></div>
                    </div>
                    <Link href={`/student/courses/${c.course_id}`} className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700">
                      <PlayCircle className="h-4 w-4" /> Continue Learning
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Upcoming + Announcements */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-slate-900">Upcoming Live Classes</h2>
                <Link href="/student/live-classes" className="text-sm font-semibold text-emerald-700">View All</Link>
              </div>
              <div className="mt-4 space-y-3">
                {upcomingClasses.map((cls) => (
                  <div key={cls.id} className="flex items-center gap-3 rounded-none border border-slate-100 p-3">
                    <div className="flex h-12 w-12 flex-none flex-col items-center justify-center rounded-none bg-emerald-50 text-emerald-700">
                      <span className="text-sm font-bold leading-none">{new Date(cls.start_at).toLocaleDateString(undefined, { day: "2-digit" })}</span>
                      <span className="text-[10px] uppercase">{new Date(cls.start_at).toLocaleDateString(undefined, { month: "short" })}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{cls.title}</p>
                      <p className="text-xs text-slate-500">{new Date(cls.start_at).toLocaleString()}</p>
                    </div>
                    <span className="rounded-none bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">Upcoming</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-slate-900">Latest Announcements</h2>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-none bg-emerald-50 text-emerald-700"><Bell className="h-4 w-4" /></span>
              </div>
              <ul className="mt-4 space-y-4">
                {announcements.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 flex-none rounded-none bg-emerald-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{a.title}</p>
                      <p className="text-xs text-slate-500">{a.is_pinned ? "Pinned platform announcement" : "Platform announcement"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{new Date(a.created_at).toLocaleDateString()}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <h2 className="font-heading text-base font-bold text-slate-900">Quick Actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: "Join Live Class", href: "/student/live-classes", color: "bg-emerald-50 text-emerald-700" },
                { label: "View Assignments", href: "/student/assignments", color: "bg-blue-50 text-blue-700" },
                { label: "Download Materials", href: "/student/progress", color: "bg-violet-50 text-violet-700" },
                { label: "Ask AI", href: "/student/support", color: "bg-amber-50 text-amber-700" },
              ].map((a, i) => {
                const icons = [VideoIcon, FileText, Download, MessageCircle];
                const Icon = icons[i] as any;
                return (
                  <Link key={a.label} href={a.href} className="flex flex-col items-center gap-2 rounded-none border border-slate-100 p-3 text-center hover:border-emerald-200 hover:bg-emerald-50/30">
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-none ${a.color}`}><Icon className="h-5 w-5" /></span>
                    <span className="text-xs font-medium text-slate-700">{a.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="font-heading text-base font-bold text-slate-900">Course Progress</h2><Link href="/student/progress" className="text-xs font-semibold text-emerald-700">View All</Link></div>
            <div className="mt-4 space-y-4">
              {studentCourses.map((course) => (
                <div key={course.enrollment_id}>
                  <div className="flex items-center justify-between text-sm"><span className="font-medium text-slate-700">{course.title}</span><span className="text-slate-500">{Number(course.progress_percent)}%</span></div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${Number(course.progress_percent)}%` }} /></div>
                </div>
              ))}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-none bg-gradient-to-br from-emerald-600 to-teal-600 p-5 text-white">
            <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10 blur-xl" />
            <p className="font-heading text-lg font-bold leading-snug">Future belongs to those who keep learning.</p>
            <p className="mt-2 text-sm text-emerald-50/90">Keep up the momentum — you&apos;re building skills that matter.</p>
            <img src={courseImages.interior} alt="Inspiration" className="mt-4 h-28 w-full rounded-none object-cover opacity-90" />
          </section>
        </div>
      </div>
    </div>
  );
}
