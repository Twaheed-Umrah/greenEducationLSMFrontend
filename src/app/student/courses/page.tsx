"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PlayCircle, Clock3, BookOpen, Search } from "lucide-react";
import { courseImages } from "@/lib/data";
import { Page, resolveMediaUrl } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

const tabs = ["In Progress", "Completed", "Not Started", "Archived"] as const;
const statusParam: Record<(typeof tabs)[number], string> = {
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
    duration_minutes: number;
    teacher: string;
  };
  display_status: string;
  progress_percent: string;
  lessons_total: number;
  lessons_done: number;
};

function courseImage(title: string, thumbnail: string | null) {
  const resolved = resolveMediaUrl(thumbnail);
  if (resolved) return resolved;
  const normalized = title.toLowerCase();
  if (normalized.includes("auto")) return courseImages.autocad;
  if (normalized.includes("sketch")) return courseImages.sketchup;
  if (normalized.includes("render")) return courseImages.rendering;
  if (normalized.includes("ai")) return courseImages.ai;
  return courseImages.classroom;
}

export default function StudentCoursesPage() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("In Progress");
  const [q, setQ] = useState("");
  const query = new URLSearchParams({ status: statusParam[activeTab] });
  if (q.trim()) query.set("q", q.trim());
  const { data: page, loading, error } = useApiResource<Page<EnrolledCourse>>(`/my-courses/?${query.toString()}`);

  const visible = useMemo(() => page?.results ?? [], [page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">My Courses</h1>
          <p className="mt-1 text-slate-600">Continue learning and track your progress across all enrolled courses.</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search my courses..." className="h-10 w-64 rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-emerald-500" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} className={`rounded-none px-4 py-1.5 text-sm font-medium ${activeTab === t ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"}`}>{t}</button>
        ))}
      </div>
      <RequestNotice loading={loading} error={error} />
      {visible.length === 0 ? (
        !loading && !error ? <div className="rounded-none border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No courses in this view. Try a different tab or search term.</div> : null
      ) : (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((c) => (
          <div key={c.enrollment_id} className="overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm">
            <img src={courseImage(c.course.title, c.course.thumbnail)} alt={c.course.title} className="h-40 w-full object-cover" />
            <div className="p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700">{c.course.level}</span>
                <span className="rounded-none bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-600">{c.display_status.replace("-", " ")}</span>
              </div>
              <h3 className="mt-2 font-heading text-base font-semibold text-slate-900 line-clamp-2">{c.course.title}</h3>
              <p className="mt-1 text-xs text-slate-500">By {c.course.teacher}</p>
              <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{Math.floor(c.course.duration_minutes / 60)}h</span>
                <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{c.lessons_total} lessons</span>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-500"><span>Progress</span><span className="font-semibold text-slate-700">{Number(c.progress_percent)}%</span></div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${Number(c.progress_percent)}%` }} /></div>
              </div>
              <Link href={`/student/courses/${c.course.id}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700">
                <PlayCircle className="h-4 w-4" /> {Number(c.progress_percent) === 0 ? "Start Learning" : "Continue Learning"}
              </Link>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}
