"use client";

import { useState } from "react";
import { Megaphone } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { enrollment_id: number; course: { id: number; title: string }; status: string };
type Announcement = { id: number; title: string; body: string; is_pinned: boolean; created_at: string };
export default function StudentAnnouncementsPage() {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/my-courses/");
  const courses = listResults(coursesResource.data ?? []);
  const [courseId, setCourseId] = useState("");
  const resource = useApiResource<Announcement[]>(courseId ? `/my-courses/${courseId}/announcements/` : null, true, Boolean(courseId));
  const announcements = listResults(resource.data ?? []);
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Learning updates</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course announcements</h1><p className="mt-1 text-slate-600">View pinned and published updates from courses you are enrolled in.</p></header>
      <label className="block max-w-xl text-sm font-medium text-slate-700">Course<select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1 h-11 w-full border border-slate-200 bg-white px-3"><option value="">Select a course</option>{courses.map((item) => <option key={item.course.id} value={item.course.id}>{item.course.title}</option>)}</select></label>
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      {courseId && <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{announcements.map((item) => <article key={item.id} className="border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><Megaphone className={`mt-0.5 h-5 w-5 shrink-0 ${item.is_pinned ? "text-amber-700" : "text-emerald-700"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-heading text-lg font-bold text-slate-900">{item.title}</h2>{item.is_pinned && <span className="bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">Pinned</span>}</div><p className="mt-1 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p><p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{item.body}</p></div></div></article>)}{!resource.loading && !resource.error && announcements.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No published announcements for this course.</p>}</section>}
    </div>
  );
}
