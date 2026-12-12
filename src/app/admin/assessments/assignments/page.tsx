"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Assignment = {
  id: number;
  course: number;
  title: string;
  instructions: string;
  total_marks: string;
  due_at: string | null;
  is_published: boolean;
  late_policy: string;
  submission_count: number;
  attachments: { id: number; original_name: string; url: string }[];
  rubric: { id: number; title: string; description: string; max_points: string }[];
};

export default function AdminAssessmentAssignmentsPage() {
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");
  const [published, setPublished] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page) });
  if (course) params.set("course", course);
  if (search.trim()) params.set("search", search.trim());
  if (published) params.set("is_published", published);
  const resource = useApiResource<Page<Assignment> | Assignment[]>(`/admin/assignments/?${params.toString()}`);
  const assignments = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment oversight</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Assignment inventory</h1><p className="mt-1 text-slate-600">Review assignments, rubrics, attachments, and submission counts. This screen is read-only.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-10 w-full border border-slate-200 pl-9 pr-3 text-sm" placeholder="Search assignment or course" /></label>
        <label className="text-sm font-medium text-slate-700">Course ID<input type="number" min="1" value={course} onChange={(event) => { setCourse(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <select aria-label="Published status" value={published} onChange={(event) => { setPublished(event.target.value); setPage(1); }} className="h-10 self-end border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option><option value="true">Published</option><option value="false">Draft</option></select>
      </section>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="space-y-3">{assignments.map((assignment) => <article key={assignment.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{assignment.title}</h2><p className="mt-1 text-sm text-slate-600">{assignment.instructions}</p></div><span className={`text-xs font-semibold ${assignment.is_published ? "text-emerald-700" : "text-slate-500"}`}>{assignment.is_published ? "Published" : "Draft"}</span></div><div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600"><span>Course #{assignment.course}</span><span>{assignment.total_marks} marks</span><span>{assignment.submission_count} submissions</span><span>Late policy: {assignment.late_policy}</span><span>{assignment.due_at ? new Date(assignment.due_at).toLocaleString() : "No due date"}</span></div>{assignment.rubric.length > 0 && <div className="border-t border-slate-100 pt-3"><p className="text-xs font-semibold text-slate-700">Rubric</p><ul className="mt-1 space-y-1 text-xs text-slate-600">{assignment.rubric.map((criterion) => <li key={criterion.id}>{criterion.title} · {criterion.max_points} points{criterion.description ? ` · ${criterion.description}` : ""}</li>)}</ul></div>}{assignment.attachments.length > 0 && <ul className="flex flex-wrap gap-2">{assignment.attachments.map((file) => <li key={file.id}><a href={file.url} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-800 hover:underline">{file.original_name}</a></li>)}</ul>}<Link href={`/admin/assessments/submissions?assignment=${assignment.id}`} className="inline-flex border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">View submissions</Link></article>)}</div>
      {!resource.loading && !resource.error && assignments.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No assignments match these filters.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
