"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Clock3, Target, TrendingUp } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Dashboard = {
  stats: { learning_hours: number; enrolled: number; completed_courses: number };
  streak: { current: number };
  daily_goal: { minutes: number; today_minutes: number; met: boolean };
  enrolled_courses: {
    enrollment_id: number;
    course_id: number;
    title: string;
    slug: string;
    status: string;
    progress_percent: string;
  }[];
};
type Goal = { daily_minutes: number; reminders_enabled: boolean; reminder_time: string | null };

export default function ProgressPage() {
  const { data, loading, error } = useApiResource<Dashboard>("/student/dashboard/");
  const goalResource = useApiResource<Goal>("/learn/goal/");
  const [goal, setGoal] = useState("");
  const [saving, setSaving] = useState(false);
  const [goalMessage, setGoalMessage] = useState("");
  const [goalError, setGoalError] = useState("");
  const courses = data?.enrolled_courses ?? [];
  const stats = [
    { label: "Learning Hours", value: data ? `${data.stats.learning_hours}h` : "—", icon: Clock3, color: "text-emerald-600 bg-emerald-50" },
    { label: "Courses Enrolled", value: data?.stats.enrolled ?? "—", icon: BookOpen, color: "text-blue-600 bg-blue-50" },
    { label: "Courses Completed", value: data?.stats.completed_courses ?? "—", icon: Target, color: "text-amber-600 bg-amber-50" },
    { label: "Current Streak", value: data ? `${data.streak.current} days` : "—", icon: TrendingUp, color: "text-rose-600 bg-rose-50" },
  ];

  async function saveGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minutes = Number(goal || goalResource.data?.daily_minutes);
    setSaving(true);
    setGoalError("");
    setGoalMessage("");
    try {
      await request<Goal>("/learn/goal/", {
        method: "PUT",
        body: { daily_minutes: minutes, reminders_enabled: goalResource.data?.reminders_enabled ?? false, reminder_time: goalResource.data?.reminder_time ?? null },
      });
      setGoalMessage("Your daily study goal was updated.");
      await goalResource.reload();
    } catch (reason) {
      setGoalError(reason instanceof Error ? reason.message : "Unable to update your study goal.");
    } finally {
      setSaving(false);
    }
  }

  const goalMinutes = data?.daily_goal.minutes ?? goalResource.data?.daily_minutes ?? 30;
  const todayMinutes = data?.daily_goal.today_minutes ?? 0;
  const goalPercent = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Progress &amp; Study Materials</h1>
        <p className="mt-1 text-slate-600">Track your learning activity, course progress, and study goal.</p>
      </div>
      <RequestNotice loading={loading} error={error} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return <div key={stat.label} className="rounded-none border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-none ${stat.color}`}><Icon className="h-5 w-5" /></span><div><p className="text-xs text-slate-500">{stat.label}</p><p className="font-heading text-xl font-bold text-slate-900">{stat.value}</p></div></div></div>;
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="font-heading text-lg font-bold text-slate-900">Today&apos;s Study Goal</h2><span className="text-sm font-semibold text-emerald-700">{data?.daily_goal.met ? "Goal complete" : `${todayMinutes} / ${goalMinutes} min`}</span></div>
          <div className="mt-4 h-3 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${goalPercent}%` }} /></div>
          <form onSubmit={saveGoal} className="mt-5 flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium text-slate-700">Daily goal (minutes)
              <input type="number" min={5} max={720} value={goal || goalResource.data?.daily_minutes || 30} onChange={(event) => setGoal(event.target.value)} className="mt-1 block h-10 w-40 rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500" />
            </label>
            <button disabled={saving} className="h-10 rounded-none bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">{saving ? "Saving..." : "Update goal"}</button>
          </form>
          <RequestNotice loading={goalResource.loading} error={goalResource.error} />
          {goalError && <p role="alert" className="mt-3 text-sm text-rose-700">{goalError}</p>}
          {goalMessage && <p role="status" className="mt-3 text-sm text-emerald-700">{goalMessage}</p>}
        </section>

        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Course-wise Progress</h2>
          <RequestNotice loading={loading} error={error} />
          <div className="mt-5 space-y-5">
            {courses.map((course) => {
              const progress = Number(course.progress_percent);
              return <div key={course.enrollment_id}><div className="flex items-center justify-between gap-2 text-sm"><Link href={`/student/courses/${course.course_id}`} className="font-medium text-slate-800 hover:text-emerald-700">{course.title}</Link><span className="font-semibold text-emerald-700">{progress}%</span></div><div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div><p className="mt-1 text-xs text-slate-500">{course.status.replaceAll("_", " ")}</p></div>;
            })}
            {!loading && courses.length === 0 && <p className="text-sm text-slate-500">Enroll in a course to see your progress here.</p>}
          </div>
        </section>
      </div>

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Course Materials</h2>
        <p className="mt-1 text-sm text-slate-500">Open a course to access its lessons, downloadable attachments, notes, and bookmarks.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => <Link key={course.enrollment_id} href={`/student/courses/${course.course_id}`} className="rounded-none border border-slate-200 p-4 text-sm font-medium text-slate-800 hover:border-emerald-300 hover:text-emerald-700">{course.title}<span className="mt-1 block text-xs font-normal text-slate-500">Open lessons and resources</span></Link>)}
          {!loading && courses.length === 0 && <p className="text-sm text-slate-500">Your course resources will appear after you enroll.</p>}
        </div>
      </section>
    </div>
  );
}
