"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Search, Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Question = {
  id: number;
  owner: number | null;
  owner_name: string | null;
  course: number | null;
  topic: string;
  difficulty: string;
  type: string;
  text: string;
  marks: string;
  negative_marks: string;
  explanation: string;
  hint: string;
  tags: string[];
  is_active: boolean;
  moderation: string;
  options: { id: number; text: string; is_correct: boolean; position: number }[];
  created_at: string;
};

export default function AdminAssessmentQuestionsPage() {
  const [query, setQuery] = useState("");
  const [moderation, setModeration] = useState("");
  const [page, setPage] = useState(1);
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set("q", query.trim());
  if (moderation) params.set("moderation", moderation);
  const resource = useApiResource<Page<Question> | Question[]>(`/admin/questions/?${params.toString()}`);
  const questions = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  async function moderate(question: Question, decision: "approve" | "flag" | "remove") {
    const reason = (reasons[question.id] ?? "").trim();
    if (decision !== "approve" && !reason) {
      setError("A reason is required to flag or remove a question.");
      return;
    }
    if (decision === "remove" && !window.confirm("Remove this question from future attempts? Existing attempts retain their saved snapshot.")) return;
    setBusyId(question.id);
    setError("");
    setNotice("");
    try {
      await request<Question>(`/admin/questions/${question.id}/moderate/`, {
        method: "POST",
        body: { decision, reason },
      });
      setNotice(`Question ${decision === "approve" ? "approved" : decision === "flag" ? "flagged" : "removed"}.`);
      await resource.reload();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Unable to moderate this question.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment oversight</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Question moderation</h1><p className="mt-1 text-slate-600">Approve, flag, or remove questions. Flagged/removed questions are excluded from new attempts.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-[1fr_220px]">
        <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="h-10 w-full border border-slate-200 pl-9 pr-3 text-sm" placeholder="Search question text or topic" /></label>
        <select value={moderation} onChange={(event) => { setModeration(event.target.value); setPage(1); }} className="h-10 border border-slate-200 bg-white px-3 text-sm"><option value="">All moderation states</option>{["approved", "flagged", "removed"].map((item) => <option key={item} value={item}>{item}</option>)}</select>
      </section>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <section className="space-y-4">{questions.map((question) => <article key={question.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{question.text}</p><p className="mt-1 text-xs capitalize text-slate-500">{question.type.replaceAll("_", " ")} · {question.difficulty} · {question.marks} marks · {question.course ? `course #${question.course}` : "global"} · {question.owner_name ?? "no owner"}</p></div><span className="text-xs capitalize text-slate-500">{question.moderation}{!question.is_active ? " · inactive" : ""}</span></div>
        {question.options.length > 0 && <ul className="grid gap-1 sm:grid-cols-2">{question.options.map((option) => <li key={option.id} className={`border p-2 text-sm ${option.is_correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-100 text-slate-700"}`}>{option.text}{option.is_correct ? " (correct)" : ""}</li>)}</ul>}
        {question.explanation && <p className="text-sm text-slate-600"><strong>Explanation:</strong> {question.explanation}</p>}
        <label className="block text-xs font-medium text-slate-600">Moderation reason<input value={reasons[question.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [question.id]: event.target.value }))} maxLength={300} className="mt-1 h-9 w-full border border-slate-200 px-3 text-sm" placeholder="Required when flagging or removing" /></label>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busyId === question.id || question.moderation === "approved"} onClick={() => void moderate(question, "approve")} className="inline-flex items-center gap-1 bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button><button type="button" disabled={busyId === question.id} onClick={() => void moderate(question, "flag")} className="inline-flex items-center gap-1 border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"><Flag className="h-3.5 w-3.5" />Flag</button><button type="button" disabled={busyId === question.id || question.moderation === "removed"} onClick={() => void moderate(question, "remove")} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Remove</button></div>
      </article>)}</section>
      {!resource.loading && !resource.error && questions.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No questions match these filters.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
