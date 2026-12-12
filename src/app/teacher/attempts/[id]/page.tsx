"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type AttemptQuestion = {
  position: number;
  type: string;
  marks: string;
  question: { text?: string; [key: string]: unknown };
  answer: unknown;
  marks_awarded?: string | null;
  feedback?: string;
  is_correct?: boolean;
  correct_answer?: unknown;
  explanation?: string;
};
type Attempt = {
  id: number;
  quiz: number;
  quiz_title: string;
  user: number;
  user_name: string;
  user_email: string;
  number: number;
  status: string;
  score: string | null;
  max_score: string;
  percent: string | null;
  passed: boolean | null;
  pending_manual_grading?: boolean;
  questions: AttemptQuestion[];
  suspicious_flags?: unknown[];
};
type GradeDraft = { marks: string; feedback: string; override: boolean; reason: string };

export default function TeacherAttemptReviewPage() {
  const { id } = useParams<{ id: string }>();
  const attemptId = /^\d+$/.test(id) ? Number(id) : null;
  const resource = useApiResource<Attempt>(attemptId ? `/teacher/attempts/${attemptId}/` : null);
  const attempt = resource.data;
  const [drafts, setDrafts] = useState<Record<number, GradeDraft>>({});
  const [resetReason, setResetReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function draftFor(question: AttemptQuestion): GradeDraft {
    return drafts[question.position] ?? {
      marks: question.marks_awarded ?? "",
      feedback: question.feedback ?? "",
      override: false,
      reason: "",
    };
  }

  async function grade(question: AttemptQuestion) {
    if (!attempt) return;
    const draft = draftFor(question);
    if (!draft.marks.trim()) {
      setError("Enter marks for this answer.");
      return;
    }
    if (draft.override && !draft.reason.trim()) {
      setError("A reason is required for a grade override.");
      return;
    }
    if (draft.override && !window.confirm("Apply this grade override? It will be recorded in grade history.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Attempt>(`/teacher/attempts/${attempt.id}/grade/`, {
        method: "POST",
        body: {
          position: question.position,
          marks: draft.marks,
          feedback: draft.feedback,
          override: draft.override,
          reason: draft.reason.trim(),
        },
      });
      setNotice(`Question ${question.position} graded.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to grade this answer.");
    } finally {
      setBusy(false);
    }
  }

  async function resetAttempt() {
    if (!attempt || !resetReason.trim()) {
      setError("A reason is required to reset an attempt.");
      return;
    }
    if (!window.confirm("Reset this attempt? This is recorded in the audit history.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(`/teacher/attempts/${attempt.id}/reset/`, { method: "POST", body: { reason: resetReason.trim() } });
      setNotice("Attempt reset.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to reset this attempt.");
    } finally {
      setBusy(false);
    }
  }

  if (!attemptId) return <p role="alert" className="text-sm text-rose-700">Invalid attempt ID.</p>;

  return (
    <div className="space-y-6">
      <header><Link href="/teacher/quizzes" className="text-sm font-medium text-blue-700 hover:underline">← Back to quizzes</Link><p className="mt-4 text-sm font-semibold uppercase tracking-wide text-blue-700">Manual grading</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">{attempt?.quiz_title ?? "Attempt review"}</h1></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {attempt && <>
        <section className="space-y-2 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{attempt.user_name} · {attempt.user_email}</h2><p className="mt-1 text-sm capitalize text-slate-600">Attempt #{attempt.number} · {attempt.status.replaceAll("_", " ")}</p></div><p className="text-sm font-semibold text-slate-800">{attempt.score ?? "—"} / {attempt.max_score}{attempt.percent !== null ? ` · ${attempt.percent}%` : ""}{attempt.passed === null ? "" : attempt.passed ? " · Passed" : " · Not passed"}</p></div>{attempt.suspicious_flags && attempt.suspicious_flags.length > 0 && <div className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><strong>Suspicious activity:</strong><pre className="mt-2 whitespace-pre-wrap text-xs">{JSON.stringify(attempt.suspicious_flags, null, 2)}</pre></div>}</section>
        <section className="space-y-4">{attempt.questions.map((question) => {
          const draft = draftFor(question);
          const answer = typeof question.answer === "string" ? question.answer || "Not answered" : JSON.stringify(question.answer ?? "Not answered");
          return <article key={question.position} className="space-y-3 border border-slate-200 bg-white p-5"><div><h2 className="font-semibold text-slate-900">{question.position}. {question.question.text ?? question.type}</h2><p className="mt-1 text-xs capitalize text-slate-500">{question.type.replaceAll("_", " ")} · maximum {question.marks} marks · awarded {question.marks_awarded ?? "pending"}</p></div><p className="whitespace-pre-wrap rounded bg-slate-50 p-3 text-sm text-slate-700"><strong>Learner answer:</strong> {answer}</p>{question.correct_answer !== undefined && <p className="text-sm text-emerald-800"><strong>Answer key:</strong> {JSON.stringify(question.correct_answer)}</p>}{question.explanation && <p className="text-sm text-slate-600"><strong>Explanation:</strong> {question.explanation}</p>}
            <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Awarded marks<input type="number" step="0.01" value={draft.marks} onChange={(event) => setDrafts((current) => ({ ...current, [question.position]: { ...draft, marks: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Feedback<input maxLength={2000} value={draft.feedback} onChange={(event) => setDrafts((current) => ({ ...current, [question.position]: { ...draft, feedback: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.override} onChange={(event) => setDrafts((current) => ({ ...current, [question.position]: { ...draft, override: event.target.checked } }))} />This changes an existing/objective grade (override)</label>{draft.override && <label className="block text-xs font-medium text-slate-700">Override reason<input maxLength={300} value={draft.reason} onChange={(event) => setDrafts((current) => ({ ...current, [question.position]: { ...draft, reason: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>}
            <button type="button" disabled={busy || attempt.status === "in_progress" || attempt.status === "reset"} onClick={() => void grade(question)} className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" />Save grade</button>
          </article>;
        })}</section>
        <section className="space-y-3 border border-rose-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Reset attempt</h2><p className="text-xs text-slate-600">Reset actions are audited and return the attempt slot under the quiz retry rules.</p><label className="block text-xs font-medium text-slate-700">Reason<input maxLength={300} value={resetReason} onChange={(event) => setResetReason(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button type="button" disabled={busy || attempt.status === "reset"} onClick={() => void resetAttempt()} className="inline-flex items-center gap-2 border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 disabled:opacity-50"><RotateCcw className="h-4 w-4" />Reset attempt</button></section>
      </>}
    </div>
  );
}
