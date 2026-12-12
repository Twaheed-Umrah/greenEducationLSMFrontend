"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { resolveMediaUrl, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Submission = {
  id: number;
  assignment: number;
  attempt_no: number;
  status: string;
  text: string;
  link_url: string;
  link_provider: string;
  is_late: boolean;
  submitted_at: string | null;
  marks: string | null;
  total_marks: string;
  feedback: string;
  version: number;
  user: number;
  user_name: string;
  user_email: string;
  files: { id: number; name: string; size_bytes: number; url: string }[];
  rubric_scores: { criterion: number; points: string; comment: string }[];
  plagiarism_score?: string | null;
  plagiarism_status?: string;
};

type GradeDraft = { marks: string; feedback: string; reason: string };

export default function AdminAssessmentSubmissionsPage() {
  const searchParams = useSearchParams();
  const [assignment, setAssignment] = useState(searchParams.get("assignment") ?? "");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [late, setLate] = useState("");
  const [page, setPage] = useState(1);
  const [drafts, setDrafts] = useState<Record<number, GradeDraft>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ page: String(page) });
  if (assignment) params.set("assignment", assignment);
  if (query.trim()) params.set("q", query.trim());
  if (status) params.set("status", status);
  if (late) params.set("late", late);
  const resource = useApiResource<Page<Submission> | Submission[]>(`/admin/submissions/?${params.toString()}`);
  const submissions = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  function draftFor(submission: Submission): GradeDraft {
    return drafts[submission.id] ?? { marks: submission.marks ?? "", feedback: submission.feedback ?? "", reason: "" };
  }

  async function overrideGrade(submission: Submission) {
    const draft = draftFor(submission);
    if (!draft.marks.trim() || !draft.reason.trim()) {
      setError("Enter marks and a reason before submitting a grade override.");
      return;
    }
    if (!window.confirm(`Override the grade for ${submission.user_name || submission.user_email}? The override is permanently audited.`)) return;
    setBusyId(submission.id);
    setError("");
    setNotice("");
    try {
      await request<Submission>(`/admin/submissions/${submission.id}/grade/`, {
        method: "POST",
        body: {
          marks: draft.marks,
          feedback: draft.feedback,
          expected_version: submission.version,
          override: true,
          reason: draft.reason.trim(),
        },
      });
      setNotice(`Grade override saved for ${submission.user_name || submission.user_email}.`);
      setDrafts((current) => ({ ...current, [submission.id]: { ...draft, reason: "" } }));
      await resource.reload();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Unable to override this submission grade.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment oversight</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Assignment submissions</h1><p className="mt-1 text-slate-600">Review submissions and apply audited administrator grade overrides.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-medium text-slate-700">Assignment ID<input type="number" min="1" value={assignment} onChange={(event) => { setAssignment(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Learner name or email<input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">All statuses</option>{["submitted", "late", "graded", "resubmit_requested"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Late submissions<select value={late} onChange={(event) => { setLate(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">All</option><option value="true">Late</option><option value="false">On time</option></select></label>
      </section>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="space-y-4">{submissions.map((submission) => {
        const draft = draftFor(submission);
        return <article key={submission.id} className="space-y-4 border border-slate-200 bg-white p-5"><header className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{submission.user_name || submission.user_email}</h2><p className="mt-1 text-xs text-slate-600">{submission.user_email} · assignment #{submission.assignment} · submission #{submission.attempt_no}</p></div><span className="text-xs capitalize text-slate-600">{submission.status.replaceAll("_", " ")}{submission.is_late ? " · late" : ""}</span></header>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600"><span>Current marks: {submission.marks ?? "not graded"} / {submission.total_marks}</span><span>Version: {submission.version}</span><span>Submitted: {submission.submitted_at ? new Date(submission.submitted_at).toLocaleString() : "—"}</span>{submission.plagiarism_status && <span>Plagiarism: {submission.plagiarism_status}{submission.plagiarism_score ? ` (${submission.plagiarism_score})` : ""}</span>}</div>
          {submission.text && <div className="whitespace-pre-wrap border-t border-slate-100 pt-3 text-sm text-slate-700">{submission.text}</div>}
          {submission.link_url && <a href={submission.link_url} target="_blank" rel="noreferrer" className="block break-all text-sm text-emerald-800 underline">{submission.link_provider || "External submission"}: {submission.link_url}</a>}
          {submission.files.length > 0 && <ul className="flex flex-wrap gap-3">{submission.files.map((file) => <li key={file.id}><a href={resolveMediaUrl(file.url) ?? "#"} target="_blank" rel="noreferrer" className="text-sm font-medium text-emerald-800 underline">{file.name}</a> <span className="text-xs text-slate-500">({Math.ceil(file.size_bytes / 1024)} KB)</span></li>)}</ul>}
          {submission.rubric_scores.length > 0 && <ul className="border-t border-slate-100 pt-3 text-xs text-slate-600">{submission.rubric_scores.map((score) => <li key={score.criterion}>Criterion #{score.criterion}: {score.points} points{score.comment ? ` · ${score.comment}` : ""}</li>)}</ul>}
          {submission.feedback && <p className="border-t border-slate-100 pt-3 text-sm text-slate-600"><strong>Existing feedback:</strong> {submission.feedback}</p>}
          <div className="grid gap-3 border-t border-amber-100 pt-4 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Override marks (max {submission.total_marks})<input type="number" min="0" max={submission.total_marks} step="0.01" value={draft.marks} onChange={(event) => setDrafts((current) => ({ ...current, [submission.id]: { ...draft, marks: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Feedback<input maxLength={5000} value={draft.feedback} onChange={(event) => setDrafts((current) => ({ ...current, [submission.id]: { ...draft, feedback: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700 sm:col-span-2">Required override reason<input maxLength={300} value={draft.reason} onChange={(event) => setDrafts((current) => ({ ...current, [submission.id]: { ...draft, reason: event.target.value } }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><div className="sm:col-span-2"><button type="button" disabled={busyId === submission.id} onClick={() => void overrideGrade(submission)} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyId === submission.id ? "Saving…" : "Apply audited grade override"}</button></div></div>
        </article>;
      })}</div>
      {!resource.loading && !resource.error && submissions.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No submissions match these filters.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
