"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Quiz = {
  id: number;
  course: number;
  title: string;
  instructions: string;
  kind: string;
  duration_minutes: number | null;
  pass_percent: number;
  max_attempts: number | null;
  is_published: boolean;
  answer_visibility: string;
  question_count: number;
  rules: { id: number; difficulty: string; topic: string; tag: string; count: number; marks_override: string | null }[];
  created_at: string;
};

export default function AdminAssessmentQuizzesPage() {
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");
  const [published, setPublished] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page) });
  if (course) params.set("course", course);
  if (search.trim()) params.set("search", search.trim());
  if (published) params.set("is_published", published);
  const resource = useApiResource<Page<Quiz> | Quiz[]>(`/admin/quizzes/?${params.toString()}`);
  const quizzes = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment oversight</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Quiz inventory</h1><p className="mt-1 text-slate-600">Review quiz configuration and question/rule counts. This screen is read-only.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3">
        <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-10 w-full border border-slate-200 pl-9 pr-3 text-sm" placeholder="Search quiz or course" /></label>
        <label className="text-sm font-medium text-slate-700">Course ID<input type="number" min="1" value={course} onChange={(event) => { setCourse(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <select aria-label="Published status" value={published} onChange={(event) => { setPublished(event.target.value); setPage(1); }} className="h-10 self-end border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option><option value="true">Published</option><option value="false">Draft</option></select>
      </section>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="space-y-3">{quizzes.map((quiz) => <article key={quiz.id} className="border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{quiz.title}</h2><p className="mt-1 text-sm text-slate-600">{quiz.instructions || "No instructions"}</p></div><span className={`text-xs font-semibold ${quiz.is_published ? "text-emerald-700" : "text-slate-500"}`}>{quiz.is_published ? "Published" : "Draft"}</span></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><div><dt className="text-xs text-slate-500">Course</dt><dd className="font-medium">#{quiz.course}</dd></div><div><dt className="text-xs text-slate-500">Questions</dt><dd className="font-medium">{quiz.question_count} fixed + {quiz.rules.length} dynamic rules</dd></div><div><dt className="text-xs text-slate-500">Kind / duration</dt><dd className="font-medium capitalize">{quiz.kind} · {quiz.duration_minutes ?? "untimed"} minutes</dd></div><div><dt className="text-xs text-slate-500">Pass / attempts</dt><dd className="font-medium">{quiz.pass_percent}% · {quiz.max_attempts ?? "unlimited"}</dd></div><div><dt className="text-xs text-slate-500">Answer visibility</dt><dd className="font-medium">{quiz.answer_visibility.replaceAll("_", " ")}</dd></div></dl>{quiz.rules.length > 0 && <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">{quiz.rules.map((rule) => <li key={rule.id}>Rule: {rule.count} {rule.difficulty || "any difficulty"} · {rule.topic || rule.tag || "any topic"}{rule.marks_override ? ` · ${rule.marks_override} marks` : ""}</li>)}</ul>}</article>)}</div>
      {!resource.loading && !resource.error && quizzes.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No quizzes match these filters.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
