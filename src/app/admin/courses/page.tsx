"use client";

import { useState } from "react";
import { Search, Check, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = {
  id: number;
  title: string;
  subtitle: string;
  status: string;
  price: string;
  enrolled_count: number;
  category: number | null;
  level: string;
};

const statusLabel = (status: string) => ({
  published: "Published",
  pending_approval: "Pending Review",
  draft: "Draft",
  archived: "Archived",
  rejected: "Rejected",
}[status] ?? status);

export default function AdminCoursesPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const params = new URLSearchParams();
  if (query.trim()) params.set("search", query.trim());
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApiResource<Page<Course> | Course[]>(`/admin/courses/?${params.toString()}`);
  const courses = listResults(data ?? []);

  async function review(course: Course, decision: "approve" | "reject") {
    setNotice("");
    setBusyId(course.id);
    try {
      await request(`/admin/courses/${course.id}/review/`, {
        method: "POST",
        body: { decision },
      });
      setNotice(`Course ${decision === "approve" ? "approved" : "rejected"}.`);
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to review course.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">Course Management</h1><p className="mt-1 text-slate-600">Review submissions, manage courses, and monitor platform content.</p></div>
      </div>
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search courses..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" /></div><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Status</option><option value="published">Published</option><option value="pending_approval">Pending Review</option><option value="draft">Draft</option><option value="archived">Archived</option></select></div>
      <RequestNotice loading={loading} error={error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Category</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Students</th><th className="px-5 py-3 font-medium">Price</th><th className="px-5 py-3 font-medium text-right">Review</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{courses.map((course) => (<tr key={course.id} className="hover:bg-slate-50/50"><td className="px-5 py-4"><p className="font-medium text-slate-900">{course.title}</p><p className="text-xs text-slate-500">{course.subtitle}</p></td><td className="px-5 py-4 text-slate-600">{course.category ?? "—"}</td><td className="px-5 py-4"><span className="rounded-none bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{statusLabel(course.status)}</span></td><td className="px-5 py-4 text-slate-700">{course.enrolled_count}</td><td className="px-5 py-4 text-slate-700">₹{course.price}</td><td className="px-5 py-4 text-right">{course.status === "pending_approval" ? <div className="inline-flex gap-1"><button disabled={busyId === course.id} onClick={() => void review(course, "approve")} className="rounded-none p-2 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50" title="Approve"><Check className="h-4 w-4" /></button><button disabled={busyId === course.id} onClick={() => void review(course, "reject")} className="rounded-none p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-50" title="Reject"><X className="h-4 w-4" /></button></div> : <span className="text-xs text-slate-400">—</span>}</td></tr>))}</tbody></table></div>
      {!loading && !error && !courses.length && <p className="p-5 text-sm text-slate-500">No courses match these filters.</p>}</div>
    </div>
  );
}
