"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Bookmark, BookOpen, Clock3, PlayCircle, Search, Users } from "lucide-react";
import { listResults, request, resolveMediaUrl, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

const tabs = ["All Courses", "In Progress", "Completed", "Not Started", "Archived"] as const;
const statusParam: Record<(typeof tabs)[number], string> = {
  "All Courses": "",
  "In Progress": "in-progress",
  Completed: "completed",
  "Not Started": "not-started",
  Archived: "archived",
};

type EnrolledCourse = {
  enrollment_id: number;
  course: {
    id: number;
    slug: string;
    title: string;
    thumbnail: string | null;
    level: string;
    category?: string;
    enrolled_count?: number;
    duration_minutes: number;
    teacher: string;
    teacher_avatar?: string | null;
  };
  display_status: string;
  progress_percent: string;
  lessons_total: number;
  lessons_done: number;
};

type WishlistRow = {
  id: number;
};

type DashboardExtras = {
  next_lessons?: {
    id: number;
    course_id: number;
    course_title: string;
    title: string;
    description: string;
    teacher: string;
    teacher_avatar: string | null;
    duration_minutes: number;
  }[];
  recommended_courses?: {
    id: number;
    slug: string;
    title: string;
    category?: string;
    enrolled_count?: number;
    rating_avg: string;
    price: string;
  }[];
};

export default function StudentCoursesPage() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("All Courses");
  const [activeCategory, setActiveCategory] = useState("All");
  const [q, setQ] = useState("");
  const [wishlistBusyId, setWishlistBusyId] = useState<number | null>(null);

  const query = new URLSearchParams();
  if (statusParam[activeTab]) query.set("status", statusParam[activeTab]);
  if (q.trim()) query.set("q", q.trim());
  const qs = query.toString();

  const { data: page, loading, error } = useApiResource<Page<EnrolledCourse>>(`/my-courses/${qs ? `?${qs}` : ""}`);
  const dashboardRes = useApiResource<DashboardExtras>("/student/dashboard/");
  const wishlistRes = useApiResource<Page<WishlistRow> | WishlistRow[]>("/wishlist/");

  const allCourses = useMemo(() => page?.results ?? [], [page]);
  const wishlistIds = useMemo(
    () => new Set(listResults(wishlistRes.data ?? []).map((w) => w.id).filter(Boolean)),
    [wishlistRes.data],
  );

  const categories = useMemo(() => {
    const names = Array.from(new Set(allCourses.map((c) => c.course.category).filter((v): v is string => Boolean(v))));
    return ["All", ...names];
  }, [allCourses]);

  const visible = useMemo(() => {
    if (activeCategory === "All") return allCourses;
    return allCourses.filter((c) => c.course.category === activeCategory);
  }, [activeCategory, allCourses]);

  const nextLessons = dashboardRes.data?.next_lessons ?? [];
  const recommended = dashboardRes.data?.recommended_courses?.[0] ?? null;

  async function toggleBookmark(courseId: number) {
    if (wishlistBusyId === courseId) return;
    setWishlistBusyId(courseId);
    try {
      if (wishlistIds.has(courseId)) {
        await request(`/wishlist/${courseId}/`, { method: "DELETE" });
      } else {
        await request(`/wishlist/${courseId}/`, { method: "POST" });
      }
      await wishlistRes.reload();
    } finally {
      setWishlistBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">My Courses</h1>
          <p className="mt-1 text-slate-600">Continue learning and track your progress across all enrolled courses.</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search my courses..."
            className="h-10 w-64 rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Status Tabs + Dynamic Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`rounded-none px-4 py-1.5 text-sm font-medium ${
                activeTab === t ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-none px-3 py-1 text-xs font-semibold ${
                  activeCategory === cat
                    ? "border border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <RequestNotice loading={loading} error={error} />

      {/* Enrolled Courses Grid */}
      {visible.length === 0 ? (
        !loading && !error ? (
          <div className="rounded-none border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
            No courses in this view. Try a different tab or search term.
          </div>
        ) : null
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const pct = Math.round(Number(c.progress_percent || 0));
            const bookmarked = wishlistIds.has(c.course.id);
            return (
              <div key={c.enrollment_id} className="flex flex-col justify-between overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm">
                <div>
                  <div className="relative">
                    <BackendImage src={c.course.thumbnail} alt={c.course.title} className="h-40 w-full object-cover" />
                    <button
                      type="button"
                      disabled={wishlistBusyId === c.course.id}
                      onClick={() => void toggleBookmark(c.course.id)}
                      aria-label={bookmarked ? "Remove from wishlist" : "Save to wishlist"}
                      className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center border shadow-sm ${
                        bookmarked ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white/95 text-slate-700 hover:text-emerald-700"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                        {c.course.category || c.course.level}
                      </span>
                      <span className="rounded-none bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-600">
                        {c.display_status.replace("-", " ")}
                      </span>
                    </div>
                    <h3 className="mt-2 font-heading text-base font-semibold text-slate-900 line-clamp-2">{c.course.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">By {c.course.teacher}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" />
                        {c.course.duration_minutes ? `${Math.floor(c.course.duration_minutes / 60)}h` : "Self-paced"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {c.lessons_done}/{c.lessons_total} lessons
                      </span>
                      {typeof c.course.enrolled_count === "number" && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {c.course.enrolled_count}
                        </span>
                      )}
                    </div>
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Progress</span>
                        <span className="font-semibold text-slate-700">
                          {pct}% ({c.lessons_done}/{c.lessons_total})
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-none bg-slate-100">
                        <div className="h-full rounded-none bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={`/student/courses/${c.course.id}`}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <PlayCircle className="h-4 w-4" /> {pct === 0 ? "Start Learning" : "Continue Learning"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Row: My Next Lessons + New Course Matching Your Interests */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-slate-900">My Next Lessons</h2>
            <Link href="/student/progress" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all progress
            </Link>
          </div>
          {nextLessons.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs text-slate-500">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Lesson</th>
                    <th className="py-2 pr-4 font-medium">Teacher</th>
                    <th className="py-2 text-right font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {nextLessons.map((lesson) => {
                    const avatar = resolveMediaUrl(lesson.teacher_avatar);
                    return (
                      <tr key={lesson.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <Link href={`/student/courses/${lesson.course_id}`} className="font-semibold text-slate-900 hover:text-emerald-700">
                            {lesson.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                            {lesson.description || lesson.course_title}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            {avatar ? (
                              <BackendImage src={avatar} alt={lesson.teacher} className="h-7 w-7 rounded-full object-cover" />
                            ) : (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-800">
                                {lesson.teacher.slice(0, 1)}
                              </span>
                            )}
                            <span className="text-xs font-medium text-slate-700">{lesson.teacher}</span>
                          </div>
                        </td>
                        <td className="py-3 text-right text-xs font-medium text-slate-600">{lesson.duration_minutes} min</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              {dashboardRes.loading ? "Loading upcoming lessons..." : "You have completed all available lessons or have no active enrollments yet."}
            </p>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-none border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-5 sm:p-6">
          {recommended ? (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">New course matching your interests</p>
                {recommended.category && (
                  <span className="mt-3 inline-block bg-emerald-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {recommended.category}
                  </span>
                )}
                <h3 className="mt-3 font-heading text-xl font-bold text-slate-900">{recommended.title}</h3>
                <p className="mt-2 text-xs text-slate-600">
                  {typeof recommended.enrolled_count === "number" ? `${recommended.enrolled_count} learners enrolled` : "Popular course"} · Rating{" "}
                  {recommended.rating_avg}
                </p>
              </div>
              <Link
                href={`/courses/${recommended.slug}`}
                className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                More details <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Explore Catalog</p>
                <h3 className="mt-3 font-heading text-lg font-bold text-slate-900">Discover more practical courses</h3>
                <p className="mt-2 text-xs text-slate-600">Browse all published Green Education courses and learning paths.</p>
              </div>
              <Link
                href="/courses"
                className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Browse courses <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
