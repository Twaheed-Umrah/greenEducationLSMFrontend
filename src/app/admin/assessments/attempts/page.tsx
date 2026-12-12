"use client";

import { useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type AttemptRow = {
  id: number;
  quiz: number;
  quiz_title: string;
  user: number;
  user_name: string;
  user_email: string;
  number: number;
  status: string;
  started_at: string | null;
  submitted_at: string | null;
  score: string | null;
  max_score: string;
  percent: string | null;
  passed: boolean | null;
  needs_manual_grading: boolean;
  flag_count: number;
  ip_address: string | null;
};

type AttemptQuestion = {
  position: number;
  type: string;
  marks: string;
  question: { text?: string; [key: string]: unknown };
  answer: unknown;
  marks_awarded?: string | null;
  feedback?: string;
  is_correct?: boolean;
};

type AttemptDetail = AttemptRow & {
  questions: AttemptQuestion[];
  audit: { action: string; actor: string; at: string; metadata: Record<string, unknown> }[];
  grade_history: { old: string | null; new: string | null; by: number; reason: string; override: boolean; at: string }[];
  suspicious_flags?: unknown[];
};

export default function AdminAssessmentAttemptsPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [manualOnly, setManualOnly] = useState(false);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [position, setPosition] = useState("");
  const [marks, setMarks] = useState("");
  const [feedback, setFeedback] = useState("");
  const [gradeReason, setGradeReason] = useState("");
  const [resetReason, setResetReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (query.trim()) params.set("q", query.trim());
  if (status) params.set("status", status);
  if (manualOnly) params.set("needs_manual_grading", "true");
  if (flaggedOnly) params.set("flagged", "true");
  const listResource = useApiResource<Page<AttemptRow> | AttemptRow[]>(`/admin/attempts/?${params.toString()}`);
  const attempts = listResults(listResource.data ?? []);
  const pageData = listResource.data && !Array.isArray(listResource.data) ? listResource.data : null;
  const detailResource = useApiResource<AttemptDetail>(selectedId ? `/admin/attempts/${selectedId}/` : null, true, Boolean(selectedId));
  const selected = detailResource.data;

  function chooseAttempt(attempt: AttemptRow) {
    setSelectedId(attempt.id);
    setPosition("");
    setMarks("");
    setFeedback("");
    setGradeReason("");
    setResetReason("");
    setActionError("");
    setNotice("");
  }

  async function submitGrade() {
    if (!selected || !position || !marks.trim() || !gradeReason.trim()) {
      setActionError("Select a question and enter marks and an override reason.");
      return;
    }
    if (!window.confirm("Apply this grade override? The change is recorded in the grade history and audit log.")) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await request<AttemptDetail>(`/admin/attempts/${selected.id}/grade/`, {
        method: "POST",
        body: { position: Number(position), marks, feedback, reason: gradeReason.trim(), override: true },
      });
      setNotice("Grade override saved.");
      await Promise.all([detailResource.reload(), listResource.reload()]);
    } catch (reasonValue) {
      setActionError(reasonValue instanceof Error ? reasonValue.message : "Unable to override this grade.");
    } finally {
      setBusy(false);
    }
  }

  async function resetAttempt() {
    if (!selected || !resetReason.trim()) {
      setActionError("A reset reason is required.");
      return;
    }
    if (!window.confirm("Reset this attempt? This action is recorded in the audit history.")) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await request<AttemptRow>(`/admin/attempts/${selected.id}/reset/`, { method: "POST", body: { reason: resetReason.trim() } });
      setNotice("Attempt reset.");
      await Promise.all([detailResource.reload(), listResource.reload()]);
    } catch (reasonValue) {
      setActionError(reasonValue instanceof Error ? reasonValue.message : "Unable to reset this attempt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment oversight</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Quiz attempts</h1><p className="mt-1 text-slate-600">Inspect answer snapshots, suspicious activity, audit history, and grade overrides.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-[1fr_180px_auto_auto]">
        <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="h-10 w-full border border-slate-200 pl-9 pr-3 text-sm" placeholder="Search learner name or email" /></label>
        <select aria-label="Attempt status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-10 border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option>{["in_progress", "submitted", "auto_submitted", "graded", "reset"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={manualOnly} onChange={(event) => { setManualOnly(event.target.checked); setPage(1); }} />Needs grading</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={flaggedOnly} onChange={(event) => { setFlaggedOnly(event.target.checked); setPage(1); }} />Has flags</label>
      </section>
      <RequestNotice loading={listResource.loading} error={listResource.error} />
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.5fr)]">
        <section className="space-y-2">{attempts.map((attempt) => <button key={attempt.id} type="button" onClick={() => chooseAttempt(attempt)} className={`block w-full border p-4 text-left ${selectedId === attempt.id ? "border-emerald-700 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-400"}`}><span className="flex items-start justify-between gap-2"><strong className="text-sm text-slate-900">{attempt.user_name || attempt.user_email}</strong><span className="text-xs capitalize text-slate-500">{attempt.status.replaceAll("_", " ")}</span></span><span className="mt-1 block text-xs text-slate-600">{attempt.quiz_title} · attempt #{attempt.number}</span><span className="mt-1 block text-xs text-slate-500">{attempt.score ?? "—"} / {attempt.max_score} marks · {attempt.flag_count} flags{attempt.needs_manual_grading ? " · grading needed" : ""}</span></button>)}
          {!listResource.loading && !listResource.error && attempts.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">No attempts match these filters.</p>}
          {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between pt-2"><button type="button" disabled={!pageData.previous || listResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || listResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Next</button></div>}</section>
        <section className="min-w-0 space-y-4">
          {!selectedId && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">Choose an attempt to inspect its details.</p>}
          {selectedId && <><RequestNotice loading={detailResource.loading} error={detailResource.error} />{selected && <>
            <article className="space-y-2 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{selected.quiz_title}</h2><p className="text-sm text-slate-600">{selected.user_name} · {selected.user_email} · attempt #{selected.number}</p></div><span className="text-sm capitalize text-slate-600">{selected.status.replaceAll("_", " ")}</span></div><p className="text-sm text-slate-600">Score {selected.score ?? "—"} / {selected.max_score} · {selected.percent ?? "—"}%{selected.passed === null ? "" : selected.passed ? " · passed" : " · not passed"}</p>{selected.suspicious_flags && selected.suspicious_flags.length > 0 && <div className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Suspicious activity:</strong><pre className="mt-2 whitespace-pre-wrap text-xs">{JSON.stringify(selected.suspicious_flags, null, 2)}</pre></div>}</article>
            <article className="space-y-3 border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Attempt answers</h3>{selected.questions.map((question) => <div key={question.position} className="space-y-2 border-t border-slate-100 pt-3"><p className="text-sm font-medium text-slate-800">{question.position}. {question.question.text ?? question.type} <span className="text-xs font-normal text-slate-500">({question.marks} marks)</span></p><p className="text-sm text-slate-600"><strong>Answer:</strong> {typeof question.answer === "string" ? question.answer || "Not answered" : JSON.stringify(question.answer ?? "Not answered")}</p><p className="text-xs text-slate-500">Awarded: {question.marks_awarded ?? "pending"}{question.feedback ? ` · ${question.feedback}` : ""}</p></div>)}</article>
            <article className="space-y-3 border border-amber-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Grade override</h3><p className="text-xs text-slate-600">Overrides require a reason and are permanently recorded in the grade and audit history.</p><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Question position<select value={position} onChange={(event) => setPosition(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Choose question</option>{selected.questions.map((question) => <option key={question.position} value={question.position}>{question.position}. {question.question.text?.slice(0, 60) || question.type}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Marks<input type="number" step="0.01" value={marks} onChange={(event) => setMarks(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div><label className="block text-xs font-medium text-slate-700">Feedback<input value={feedback} onChange={(event) => setFeedback(event.target.value)} maxLength={2000} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="block text-xs font-medium text-slate-700">Override reason<input value={gradeReason} onChange={(event) => setGradeReason(event.target.value)} maxLength={300} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button type="button" disabled={busy || selected.questions.length === 0} onClick={() => void submitGrade()} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Apply grade override"}</button></article>
            <article className="space-y-3 border border-rose-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Reset attempt</h3><p className="text-xs text-slate-600">The reset is audited and may allow the learner to start a new attempt according to quiz rules.</p><label className="block text-xs font-medium text-slate-700">Reason<input value={resetReason} onChange={(event) => setResetReason(event.target.value)} maxLength={300} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button type="button" disabled={busy || selected.status === "reset"} onClick={() => void resetAttempt()} className="inline-flex items-center gap-2 border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 disabled:opacity-50"><RotateCcw className="h-4 w-4" />Reset attempt</button></article>
            <article className="space-y-3 border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Grade history</h3>{selected.grade_history.length ? selected.grade_history.map((item, index) => <div key={`${item.at}-${index}`} className="border-t border-slate-100 pt-2 text-xs text-slate-600">{item.old ?? "—"} → {item.new ?? "reset"} · {item.override ? "override" : "manual grade"} · {item.reason} · {new Date(item.at).toLocaleString()}</div>) : <p className="text-sm text-slate-500">No grade history.</p>}</article>
            <article className="space-y-3 border border-slate-200 bg-white p-5"><h3 className="font-semibold text-slate-900">Audit events</h3>{selected.audit.length ? selected.audit.map((item, index) => <div key={`${item.at}-${index}`} className="border-t border-slate-100 pt-2 text-xs text-slate-600">{item.action} · {item.actor} · {new Date(item.at).toLocaleString()}<pre className="mt-1 whitespace-pre-wrap">{JSON.stringify(item.metadata)}</pre></div>) : <p className="text-sm text-slate-500">No audit events.</p>}</article>
          </>}</>}
        </section>
      </div>
    </div>
  );
}
