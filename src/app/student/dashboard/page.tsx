"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Video,
} from "lucide-react";
import { BackendImage } from "@/components/BackendImage";
import { listResults, request, resolveMediaUrl, type Page } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type StudentDashboardData = {
  welcome: { name: string; has_courses: boolean };
  stats: {
    enrolled: number;
    in_progress?: number;
    completed_courses: number;
    certificates: number;
    learning_hours: number;
    points?: number;
  };
  streak: { current: number; longest?: number };
  daily_goal: { minutes: number; today_minutes: number; met: boolean };
  weekly_learning?: { days: { date: string; minutes: number }[]; total_hours: number };
  upcoming_live_classes: { id: number; title: string; course_id: number; start_at: string; duration_minutes: number }[];
  assignment_deadlines?: { id: number; title: string; course_id: number; due_at: string }[];
  quiz_schedule?: { id: number; title: string; course_id: number; starts_at: string | null; ends_at: string | null }[];
  announcements: { id: number; title: string; course_id: number | null; is_pinned: boolean; created_at: string }[];
};

type MyCourseRow = {
  enrollment_id: number;
  status: string;
  display_status: string;
  progress_percent: string;
  lessons_total: number;
  lessons_done: number;
  course: {
    id: number;
    slug: string;
    title: string;
    thumbnail: string | null;
    level: string;
    duration_minutes: number;
    teacher: string;
  };
};

type PersonalTodo = {
  id: number;
  title: string;
  done: boolean;
  due_date: string | null;
  created_at: string;
};

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error } = useApiResource<StudentDashboardData>("/student/dashboard/");
  const myCoursesRes = useApiResource<Page<MyCourseRow> | MyCourseRow[]>("/my-courses/");
  const todosRes = useApiResource<PersonalTodo[]>("/student/todos/");
  const myCourses = useMemo(() => listResults(myCoursesRes.data ?? []), [myCoursesRes.data]);
  const todos = useMemo(() => todosRes.data ?? [], [todosRes.data]);

  const [courseTab, setCourseTab] = useState<"all" | "active" | "completed">("all");
  const [todoTab, setTodoTab] = useState<"all" | "open" | "closed">("all");
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIso, setSelectedDayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [addingTodo, setAddingTodo] = useState(false);
  const [newTodoText, setNewTodoText] = useState("");
  const [todoBusy, setTodoBusy] = useState(false);
  const [todoError, setTodoError] = useState("");

  const avatarSrc = resolveMediaUrl(user?.avatar);

  // Weekly activity bars (7 days from backend or zero-filled)
  const weeklyDays = useMemo(() => {
    const days = data?.weekly_learning?.days ?? [];
    if (days.length > 0) return days;
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { date: d.toISOString().slice(0, 10), minutes: 0 };
    });
  }, [data?.weekly_learning?.days]);

  const maxMinutes = Math.max(30, ...weeklyDays.map((d) => d.minutes));
  const weeklyHours = data?.weekly_learning?.total_hours ?? data?.stats.learning_hours ?? 0;

  // Overall progress ring
  const avgProgress = useMemo(() => {
    if (myCourses.length === 0) return 0;
    const sum = myCourses.reduce((acc, c) => acc + Number(c.progress_percent || 0), 0);
    return Math.round(sum / myCourses.length);
  }, [myCourses]);

  const inProgressCount = data?.stats.in_progress ?? myCourses.filter((c) => c.status === "active").length;
  const completedCount = data?.stats.completed_courses ?? myCourses.filter((c) => c.status === "completed").length;
  const upcomingCount = (data?.upcoming_live_classes.length ?? 0) + (data?.assignment_deadlines?.length ?? 0) + (data?.quiz_schedule?.length ?? 0);

  // Filtered courses
  const filteredCourses = useMemo(() => {
    if (courseTab === "active") return myCourses.filter((c) => c.status === "active");
    if (courseTab === "completed") return myCourses.filter((c) => c.status === "completed");
    return myCourses;
  }, [courseTab, myCourses]);

  // Calendar week strip (Monday - Sunday)
  const weekDays = useMemo(() => {
    const base = new Date();
    base.setDate(base.getDate() + weekOffset * 7);
    const day = base.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      return {
        iso: d.toISOString().slice(0, 10),
        short: d.toLocaleDateString(undefined, { weekday: "narrow" }),
        num: d.getDate(),
        monthLabel: d.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      };
    });
  }, [weekOffset]);

  const eventDates = useMemo(() => {
    const dates = new Set<string>();
    data?.upcoming_live_classes.forEach((c) => dates.add(c.start_at.slice(0, 10)));
    data?.assignment_deadlines?.forEach((a) => dates.add(a.due_at.slice(0, 10)));
    data?.quiz_schedule?.forEach((q) => {
      if (q.starts_at) dates.add(q.starts_at.slice(0, 10));
    });
    return dates;
  }, [data]);

  // Combined To-Do items (assignments + quizzes + personal tasks)
  const combinedTodos = useMemo(() => {
    const items: { id: string; rawId?: number; title: string; subtitle: string; date: string; href?: string; done: boolean; personal: boolean }[] = [];
    (data?.assignment_deadlines ?? []).forEach((a) => {
      items.push({
        id: `asg-${a.id}`,
        title: a.title,
        subtitle: "Assignment due",
        date: new Date(a.due_at).toLocaleDateString(),
        href: "/student/assignments",
        done: false,
        personal: false,
      });
    });
    (data?.quiz_schedule ?? []).forEach((q) => {
      items.push({
        id: `quiz-${q.id}`,
        title: q.title,
        subtitle: "Scheduled quiz",
        date: q.starts_at ? new Date(q.starts_at).toLocaleDateString() : "Open",
        href: "/student/quizzes",
        done: false,
        personal: false,
      });
    });
    todos.forEach((t) => {
      items.push({
        id: `todo-${t.id}`,
        rawId: t.id,
        title: t.title,
        subtitle: "Personal study task",
        date: t.due_date ? new Date(t.due_date).toLocaleDateString() : new Date(t.created_at).toLocaleDateString(),
        done: t.done,
        personal: true,
      });
    });
    if (todoTab === "open") return items.filter((i) => !i.done);
    if (todoTab === "closed") return items.filter((i) => i.done);
    return items;
  }, [data?.assignment_deadlines, data?.quiz_schedule, todoTab, todos]);

  async function addTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTodoText.trim() || todoBusy) return;
    setTodoBusy(true);
    setTodoError("");
    try {
      await request("/student/todos/", { method: "POST", body: { title: newTodoText.trim() } });
      setNewTodoText("");
      setAddingTodo(false);
      await todosRes.reload();
    } catch (reason) {
      setTodoError(reason instanceof Error ? reason.message : "Unable to add task.");
    } finally {
      setTodoBusy(false);
    }
  }

  async function toggleTodo(rawId: number, currentDone: boolean) {
    if (todoBusy) return;
    setTodoBusy(true);
    setTodoError("");
    try {
      await request(`/student/todos/${rawId}/`, { method: "PATCH", body: { done: !currentDone } });
      await todosRes.reload();
    } catch (reason) {
      setTodoError(reason instanceof Error ? reason.message : "Unable to update task.");
    } finally {
      setTodoBusy(false);
    }
  }

  async function removeTodo(rawId: number) {
    if (todoBusy) return;
    setTodoBusy(true);
    setTodoError("");
    try {
      await request(`/student/todos/${rawId}/`, { method: "DELETE" });
      await todosRes.reload();
    } catch (reason) {
      setTodoError(reason instanceof Error ? reason.message : "Unable to delete task.");
    } finally {
      setTodoBusy(false);
    }
  }

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (avgProgress / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Welcome Banner (existing theme) */}
      <section className="relative overflow-hidden rounded-none border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-200/30 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 rounded-none bg-white/80 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Welcome back 👋
            </p>
            <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
              {data?.welcome.name ?? user?.name ?? "Learner"}!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Let&apos;s learn something new today — track your activity, courses, and upcoming tasks.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Enrolled", value: data?.stats.enrolled ?? 0, icon: BookOpen, color: "text-emerald-600 bg-emerald-50" },
              { label: "Completed", value: completedCount, icon: CheckCircle2, color: "text-blue-600 bg-blue-50" },
              { label: "Certificates", value: data?.stats.certificates ?? 0, icon: Award, color: "text-amber-600 bg-amber-50" },
              { label: "Streak", value: `${data?.streak.current ?? 0}d`, icon: Flame, color: "text-rose-600 bg-rose-50" },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="rounded-none border border-white/70 bg-white/80 px-3 py-2.5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-none ${s.color}`}>
                      <Icon className="h-4 w-4" />
                    </span>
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
        <div className="mt-3">
          <RequestNotice loading={loading} error={error} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
        {/* Left / Main 2-column area */}
        <div className="space-y-6">
          {/* Activity + Progress Row */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Activity Card */}
            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-slate-900">Activity</h2>
                <span className="rounded-none border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                  This week
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-emerald-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-none bg-emerald-50">
                  <TrendingUp className="h-3.5 w-3.5" />
                </span>
                <span>
                  Daily goal: {data?.daily_goal.today_minutes ?? 0}/{data?.daily_goal.minutes ?? 30} min today
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-heading text-2xl font-bold text-slate-900">{weeklyHours}h</span>
                <span className="text-xs text-slate-500">Hours spent</span>
              </div>
              <div className="mt-5 grid h-36 grid-cols-7 items-end gap-2.5">
                {weeklyDays.map((day) => {
                  const pct = Math.max(8, Math.round((day.minutes / maxMinutes) * 100));
                  const label = new Date(day.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short" });
                  return (
                    <div key={day.date} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <div className="flex h-full w-full items-end rounded-none bg-slate-100 p-0.5">
                        <div
                          title={`${day.date}: ${day.minutes} min`}
                          className="w-full rounded-none bg-emerald-600 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-500">{label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Progress Card */}
            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-slate-900">Progress</h2>
                <Link href="/student/progress" className="text-xs font-semibold text-emerald-700 hover:underline">
                  Details
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-[150px_1fr] sm:items-center">
                <div className="flex flex-col items-center justify-center rounded-none border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium text-slate-500">Overall</p>
                  <div className="relative mt-2 flex h-24 w-24 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                      <circle cx="48" cy="48" r={ringRadius} stroke="#e2e8f0" strokeWidth="8" fill="none" />
                      <circle
                        cx="48"
                        cy="48"
                        r={ringRadius}
                        stroke="#059669"
                        strokeWidth="8"
                        strokeLinecap="butt"
                        fill="none"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span className="absolute font-heading text-lg font-bold text-slate-900">{avgProgress}%</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">{myCourses.length} total courses</p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-3 rounded-none border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-none bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-heading text-base font-bold leading-none text-slate-900">{completedCount}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Completed</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-none border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-none bg-amber-100 text-amber-700">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-heading text-base font-bold leading-none text-slate-900">{inProgressCount}</p>
                      <p className="mt-0.5 text-xs text-slate-500">In Progress</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-none border border-slate-100 bg-slate-50/60 px-3 py-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-none bg-blue-100 text-blue-700">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-heading text-base font-bold leading-none text-slate-900">{upcomingCount}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Upcoming Tasks &amp; Classes</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Courses in Progress */}
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">Courses in Progress</h2>
                <div className="mt-2 flex gap-4 text-xs font-semibold">
                  {(["all", "active", "completed"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCourseTab(tab)}
                      className={`border-b-2 pb-1 capitalize transition ${
                        courseTab === tab
                          ? "border-emerald-600 text-emerald-700"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 rounded-none border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add new
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {filteredCourses.slice(0, 6).map((item) => {
                const pct = Math.round(Number(item.progress_percent || 0));
                return (
                  <div key={item.enrollment_id} className="flex flex-col justify-between rounded-none border border-slate-200 bg-white p-4">
                    <div>
                      <div className="flex items-start gap-3">
                        <BackendImage
                          src={item.course.thumbnail}
                          alt={item.course.title}
                          className="h-11 w-11 flex-none rounded-none object-cover"
                        />
                        <div className="min-w-0">
                          <h3 className="truncate font-heading text-sm font-bold text-slate-900">{item.course.title}</h3>
                          <p className="text-xs capitalize text-slate-500">{item.course.level.replaceAll("_", " ")} level</p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-500">
                        <span>{item.lessons_total} lessons</span>
                        <span>•</span>
                        <span>{item.course.duration_minutes ? `${Math.round(item.course.duration_minutes / 60)}h` : "Self-paced"}</span>
                      </div>

                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{pct}% Finish</span>
                          <span className="text-[11px] text-slate-500">
                            {item.lessons_done}/{item.lessons_total} Lessons
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-none bg-slate-100">
                          <div className="h-full rounded-none bg-emerald-600" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800">{item.course.teacher}</p>
                        <p className="text-[10px] text-slate-500">Instructor</p>
                      </div>
                      <Link
                        href={`/student/courses/${item.course.id}`}
                        className="inline-flex items-center gap-1 rounded-none bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <PlayCircle className="h-3.5 w-3.5" /> Resume
                      </Link>
                    </div>
                  </div>
                );
              })}

              {filteredCourses.length === 0 && !myCoursesRes.loading && (
                <div className="rounded-none border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 md:col-span-3">
                  No courses in this tab yet.{" "}
                  <Link href="/courses" className="font-semibold text-emerald-700 underline">
                    Browse courses
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Upcoming Live Classes + Announcements */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-slate-900">Upcoming Live Classes</h2>
                <Link href="/student/live-classes" className="text-xs font-semibold text-emerald-700 hover:underline">
                  View All
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data?.upcoming_live_classes.map((cls) => (
                  <div key={cls.id} className="flex items-center gap-3 rounded-none border border-slate-100 p-3">
                    <div className="flex h-11 w-11 flex-none flex-col items-center justify-center rounded-none bg-emerald-50 text-emerald-700">
                      <Video className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{cls.title}</p>
                      <p className="text-xs text-slate-500">{new Date(cls.start_at).toLocaleString()}</p>
                    </div>
                    <Link href="/student/live-classes" className="rounded-none bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800">
                      Join
                    </Link>
                  </div>
                ))}
                {!loading && (data?.upcoming_live_classes.length ?? 0) === 0 && (
                  <p className="text-sm text-slate-500">No upcoming live classes right now.</p>
                )}
              </div>
            </section>

            <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-slate-900">Latest Announcements</h2>
                <Link href="/student/announcements" className="inline-flex h-7 w-7 items-center justify-center rounded-none bg-emerald-50 text-emerald-700">
                  <Bell className="h-4 w-4" />
                </Link>
              </div>
              <ul className="mt-4 space-y-3">
                {data?.announcements.map((a) => (
                  <li key={a.id} className="flex gap-3 border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                    <span className="mt-1.5 h-2 w-2 flex-none rounded-none bg-emerald-500" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">{a.title}</p>
                      <p className="text-xs text-slate-500">
                        {a.is_pinned ? "Pinned" : "Announcement"} · {new Date(a.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </li>
                ))}
                {!loading && (data?.announcements.length ?? 0) === 0 && (
                  <p className="text-sm text-slate-500">No announcements yet.</p>
                )}
              </ul>
            </section>
          </div>
        </div>

        {/* Right Column: Profile + Weekly Calendar + To-Do List */}
        <div className="space-y-6">
          {/* Student Profile Card */}
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-slate-900">Profile</h2>
              <Link href="/student/profile" className="text-xs font-semibold text-emerald-700 hover:underline">
                Edit
              </Link>
            </div>
            <div className="mt-4 flex flex-col items-center text-center">
              <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-emerald-500 bg-emerald-50">
                {avatarSrc ? (
                  <BackendImage src={avatarSrc} alt={user?.name ?? "Student"} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-heading text-xl font-bold text-emerald-800">
                    {(user?.name ?? "S")
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                )}
              </div>
              <p className="mt-3 inline-flex items-center gap-1.5 font-heading text-base font-bold text-slate-900">
                {user?.name ?? data?.welcome.name ?? "Student"}
                <UserCheck className="h-4 w-4 text-emerald-600" />
              </p>
              <p className="text-xs text-slate-500">Student</p>
            </div>

            {/* Mini Weekly Calendar Strip */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <button type="button" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week" className="p-1 hover:bg-slate-100">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span>{weekDays[3]?.monthLabel}</span>
                <button type="button" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week" className="p-1 hover:bg-slate-100">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                {weekDays.map((day) => {
                  const selected = day.iso === selectedDayIso;
                  const hasEvent = eventDates.has(day.iso);
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => setSelectedDayIso(day.iso)}
                      className={`flex flex-col items-center py-2 text-xs transition ${
                        selected
                          ? "bg-emerald-600 font-bold text-white"
                          : "bg-slate-50 text-slate-700 hover:bg-emerald-50"
                      }`}
                    >
                      <span className={`text-[10px] ${selected ? "text-emerald-100" : "text-slate-400"}`}>{day.short}</span>
                      <span className="mt-1">{day.num}</span>
                      {hasEvent && <span className={`mt-1 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-emerald-600"}`} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* To Do List */}
          <section className="rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-slate-900">To Do List</h2>
              <button
                type="button"
                onClick={() => setAddingTodo((prev) => !prev)}
                aria-label="Add study task"
                className="inline-flex h-7 w-7 items-center justify-center border border-slate-200 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex gap-3 border-b border-slate-100 pb-2 text-xs font-semibold">
              {(["all", "open", "closed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTodoTab(tab)}
                  className={`capitalize ${todoTab === tab ? "text-emerald-700" : "text-slate-400 hover:text-slate-700"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {todoError && <p role="alert" className="mt-2 text-xs text-rose-700">{todoError}</p>}

            {addingTodo && (
              <form onSubmit={addTodo} className="mt-3 flex gap-1.5">
                <input
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  placeholder="Add study goal..."
                  className="h-8 flex-1 border border-slate-200 px-2.5 text-xs outline-none focus:border-emerald-500"
                />
                <button type="submit" className="bg-emerald-600 px-2.5 text-xs font-semibold text-white">
                  Add
                </button>
              </form>
            )}

            <div className="mt-3 space-y-2.5">
              {combinedTodos.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-2 rounded-none border border-slate-100 bg-slate-50/70 p-3">
                  <div className="min-w-0">
                    {item.href ? (
                      <Link href={item.href} className="block truncate text-xs font-semibold text-slate-900 hover:text-emerald-700">
                        {item.title}
                      </Link>
                    ) : (
                      <p className={`truncate text-xs font-semibold ${item.done ? "text-slate-400 line-through" : "text-slate-900"}`}>
                        {item.title}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.subtitle} · {item.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {item.personal && item.rawId !== undefined ? (
                      <>
                        <button
                          type="button"
                          disabled={todoBusy}
                          onClick={() => void toggleTodo(item.rawId!, item.done)}
                          aria-label="Toggle task"
                          className={`inline-flex h-6 w-6 items-center justify-center border ${
                            item.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={todoBusy}
                          onClick={() => void removeTodo(item.rawId!)}
                          aria-label="Delete task"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center bg-emerald-50 text-emerald-700">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {combinedTodos.length === 0 && (
                <p className="py-3 text-center text-xs text-slate-500">No tasks in this list yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
