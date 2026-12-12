"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Download, Plus, Save, Trash2 } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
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
  shuffle_questions: boolean;
  shuffle_options: boolean;
  answer_visibility: string;
  results_release_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  retake_cooldown_minutes: number;
  retake_only_if_failed: boolean;
  is_published: boolean;
  question_count: number;
  rules: QuizRule[];
  updated_at: string;
};
type QuizRule = { id?: number; difficulty: string; topic: string; tag: string; count: number; marks_override: string | null };
type Question = { id: number; text: string; type: string; difficulty: string; marks: string; is_active: boolean };
type AttachedQuestion = { position: number; marks_override: string | null; question: Question };
type Attempt = { id: number; quiz_title: string; user_name: string; user_email: string; number: number; status: string; score: string | null; max_score: string; percent: string | null; passed: boolean | null; needs_manual_grading: boolean; flag_count: number; submitted_at: string | null };
type QuizAnalytics = {
  attempts_graded: number;
  learners: number;
  average_percent: string | null;
  pass_rate: number | null;
  average_seconds: number | null;
  distribution: Record<string, number>;
  pending_manual_grading: number;
  flagged_attempts: number;
  questions: { question: number; shown: number; answered: number; correct: number; correct_rate: number | null; avg_marks: string | null }[];
};

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TeacherQuizWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const quizId = /^\d+$/.test(id) ? Number(id) : null;
  const quizPath = quizId ? `/teacher/quizzes/${quizId}/` : null;
  const quizResource = useApiResource<Quiz>(quizPath);
  const quiz = quizResource.data;
  const attachedResource = useApiResource<AttachedQuestion[]>(quizId ? `/teacher/quizzes/${quizId}/questions/` : null);
  const [bankPage, setBankPage] = useState(1);
  const bankResource = useApiResource<Page<Question> | Question[]>(quiz?.course ? `/teacher/questions/?course=${quiz.course}&page=${bankPage}` : null);
  const bankQuestions = listResults(bankResource.data ?? []);
  const bankPageData = bankResource.data && !Array.isArray(bankResource.data) ? bankResource.data : null;
  const [selectionOverrides, setSelectionOverrides] = useState<Record<number, boolean>>({});
  const [marksOverrides, setMarksOverrides] = useState<Record<number, string>>({});
  const [rulesDraft, setRulesDraft] = useState<QuizRule[] | null>(null);
  const [attemptQuery, setAttemptQuery] = useState("");
  const [attemptStatus, setAttemptStatus] = useState("");
  const [manualOnly, setManualOnly] = useState(false);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [passed, setPassed] = useState("");
  const [attemptPage, setAttemptPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showAnalytics, setShowAnalytics] = useState(false);

  const attemptParams = new URLSearchParams({ page: String(attemptPage) });
  if (attemptQuery.trim()) attemptParams.set("q", attemptQuery.trim());
  if (attemptStatus) attemptParams.set("status", attemptStatus);
  if (manualOnly) attemptParams.set("needs_manual_grading", "true");
  if (flaggedOnly) attemptParams.set("flagged", "true");
  if (passed) attemptParams.set("passed", passed);
  const attemptsResource = useApiResource<Page<Attempt> | Attempt[]>(quizId ? `/teacher/quizzes/${quizId}/attempts/?${attemptParams.toString()}` : null);
  const attempts = listResults(attemptsResource.data ?? []);
  const attemptPageData = attemptsResource.data && !Array.isArray(attemptsResource.data) ? attemptsResource.data : null;
  const analyticsResource = useApiResource<QuizAnalytics>(quizId ? `/teacher/quizzes/${quizId}/analytics/` : null, true, false);

  async function saveQuiz(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quizId) return;
    const form = new FormData(event.currentTarget);
    const datetime = (name: string) => {
      const value = String(form.get(name) ?? "");
      return value ? new Date(value).toISOString() : null;
    };
    const numberOrNull = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value ? Number(value) : null;
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Quiz>(`/teacher/quizzes/${quizId}/`, {
        method: "PATCH",
        body: {
          title: String(form.get("title") ?? "").trim(),
          instructions: String(form.get("instructions") ?? ""),
          kind: String(form.get("kind") ?? "quiz"),
          duration_minutes: numberOrNull("duration_minutes"),
          pass_percent: Number(form.get("pass_percent")),
          max_attempts: numberOrNull("max_attempts"),
          shuffle_questions: form.get("shuffle_questions") === "on",
          shuffle_options: form.get("shuffle_options") === "on",
          answer_visibility: String(form.get("answer_visibility") ?? "after_submit"),
          results_release_at: datetime("results_release_at"),
          starts_at: datetime("starts_at"),
          ends_at: datetime("ends_at"),
          retake_cooldown_minutes: Number(form.get("retake_cooldown_minutes") || 0),
          retake_only_if_failed: form.get("retake_only_if_failed") === "on",
        },
      });
      setNotice("Quiz settings saved.");
      await quizResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save quiz settings.");
    } finally {
      setBusy(false);
    }
  }

  async function saveQuestions() {
    if (!quizId || !attachedResource.data) return;
    const attached = new Map<number, string | null>(attachedResource.data.map((item) => [item.question.id, item.marks_override]));
    for (const [rawId, selected] of Object.entries(selectionOverrides)) {
      const questionId = Number(rawId);
      if (selected && !attached.has(questionId)) attached.set(questionId, null);
      if (!selected) attached.delete(questionId);
    }
    const questions = [...attached.entries()].map(([question, oldOverride]) => {
      const rawOverride = marksOverrides[question];
      const override = rawOverride === undefined ? oldOverride : rawOverride.trim() ? rawOverride.trim() : null;
      return { question, ...(override === null ? {} : { marks_override: override }) };
    });
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<AttachedQuestion[]>(`/teacher/quizzes/${quizId}/questions/`, { method: "PUT", body: { questions } });
      setNotice("Quiz question list saved.");
      setSelectionOverrides({});
      setMarksOverrides({});
      await Promise.all([attachedResource.reload(), quizResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save quiz questions.");
    } finally {
      setBusy(false);
    }
  }

  async function saveRules() {
    if (!quizId || !rulesDraft) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const rules = rulesDraft.map(({ difficulty, topic, tag, count, marks_override }) => ({
        difficulty, topic: topic.trim(), tag: tag.trim(), count: Number(count),
        marks_override: marks_override?.trim() || null,
      }));
      await request<QuizRule[]>(`/teacher/quizzes/${quizId}/rules/`, { method: "PUT", body: { rules } });
      setNotice("Question selection rules saved.");
      setRulesDraft(null);
      await quizResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save quiz rules.");
    } finally {
      setBusy(false);
    }
  }

  async function runQuizAction(action: "publish" | "unpublish" | "duplicate" | "delete") {
    if (!quizId) return;
    if ((action === "delete" || action === "unpublish") && !window.confirm(action === "delete" ? "Delete this quiz? This cannot be undone." : "Unpublish this quiz?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (action === "delete") {
        await request<void>(`/teacher/quizzes/${quizId}/`, { method: "DELETE" });
        router.push("/teacher/quizzes");
      } else {
        const result = await request<Quiz>(`/teacher/quizzes/${quizId}/actions/${action}/`, { method: "POST", body: {} });
        if (action === "duplicate") router.push(`/teacher/quizzes/${result.id}`);
        else {
          setNotice(`Quiz ${action}ed.`);
          await quizResource.reload();
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to ${action} quiz.`);
    } finally {
      setBusy(false);
    }
  }

  async function loadAnalytics() {
    setShowAnalytics(true);
    await analyticsResource.reload();
  }

  async function exportAttempts(format: "csv" | "xlsx") {
    if (!quizId) return;
    setBusy(true);
    setError("");
    try {
      await downloadFile(`/teacher/quizzes/${quizId}/attempts/export/?fmt=${format}`, `quiz-${quizId}-attempts.${format}`);
      setNotice("Attempt export downloaded.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to export attempts.");
    } finally {
      setBusy(false);
    }
  }

  if (!quizId) return <p role="alert" className="text-sm text-rose-700">Invalid quiz ID.</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Quiz workspace</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">{quiz?.title ?? "Loading quiz…"}</h1><p className="mt-1 text-slate-600">Manage quiz settings, fixed questions, dynamic rules, analytics, attempts, and lifecycle.</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void runQuizAction(quiz?.is_published ? "unpublish" : "publish")} className="border border-blue-700 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50">{quiz?.is_published ? "Unpublish" : "Publish"}</button><button type="button" disabled={busy} onClick={() => void runQuizAction("duplicate")} className="border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Duplicate</button><button type="button" disabled={busy} onClick={() => void runQuizAction("delete")} className="border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">Delete</button></div></header>
      <RequestNotice loading={quizResource.loading} error={quizResource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {quiz && <>
        <form key={quiz.updated_at} onSubmit={saveQuiz} className="space-y-4 border border-slate-200 bg-white p-5">
          <div><h2 className="font-heading text-lg font-bold text-slate-900">Quiz settings</h2><p className="mt-1 text-xs text-slate-500">Course #{quiz.course} · {quiz.question_count} fixed questions · {quiz.is_published ? "Published" : "Draft"}</p></div>
          <div className="grid gap-3 md:grid-cols-2"><label className="text-xs font-medium text-slate-700">Title<input name="title" required maxLength={200} defaultValue={quiz.title} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Quiz kind<select name="kind" defaultValue={quiz.kind} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["quiz", "final_exam", "certification"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label></div>
          <label className="block text-xs font-medium text-slate-700">Instructions<textarea name="instructions" defaultValue={quiz.instructions} rows={3} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-xs font-medium text-slate-700">Duration (minutes)<input name="duration_minutes" type="number" min="1" max="1440" defaultValue={quiz.duration_minutes ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Pass percent<input name="pass_percent" type="number" min="0" max="100" required defaultValue={quiz.pass_percent} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Maximum attempts<input name="max_attempts" type="number" min="1" max="100" defaultValue={quiz.max_attempts ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Retake cooldown (minutes)<input name="retake_cooldown_minutes" type="number" min="0" max="525600" defaultValue={quiz.retake_cooldown_minutes} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Answer visibility<select name="answer_visibility" defaultValue={quiz.answer_visibility} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["immediate", "after_submit", "after_end", "scheduled", "never"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label><div className="grid grid-cols-2 gap-2"><label className="text-xs text-slate-700">Starts at<input name="starts_at" type="datetime-local" defaultValue={localDateValue(quiz.starts_at)} className="mt-1 h-10 w-full border border-slate-200 px-2 text-xs" /></label><label className="text-xs text-slate-700">Ends at<input name="ends_at" type="datetime-local" defaultValue={localDateValue(quiz.ends_at)} className="mt-1 h-10 w-full border border-slate-200 px-2 text-xs" /></label></div></div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Scheduled result release<input name="results_release_at" type="datetime-local" defaultValue={localDateValue(quiz.results_release_at)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><div className="flex flex-wrap gap-4 pt-6 text-sm text-slate-700"><label className="flex items-center gap-2"><input name="shuffle_questions" type="checkbox" defaultChecked={quiz.shuffle_questions} />Shuffle questions</label><label className="flex items-center gap-2"><input name="shuffle_options" type="checkbox" defaultChecked={quiz.shuffle_options} />Shuffle options</label><label className="flex items-center gap-2"><input name="retake_only_if_failed" type="checkbox" defaultChecked={quiz.retake_only_if_failed} />Retakes only after failure</label></div></div>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" />Save settings</button>
        </form>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Fixed questions</h2><p className="mt-1 text-xs text-slate-500">Saving replaces the quiz’s full fixed-question list. Existing attached questions outside the currently loaded bank page are preserved.</p></div><button type="button" disabled={busy || attachedResource.loading} onClick={() => void saveQuestions()} className="bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save className="mr-1 inline h-4 w-4" />Save question list</button></div><RequestNotice loading={attachedResource.loading || bankResource.loading} error={attachedResource.error || bankResource.error} />
          {attachedResource.data && attachedResource.data.length > 0 && <div className="space-y-2 border-b border-slate-100 pb-4"><h3 className="text-sm font-semibold text-slate-800">Currently attached</h3>{attachedResource.data.map((item) => { const selected = selectionOverrides[item.question.id] ?? true; return <div key={item.question.id} className="flex flex-wrap items-center gap-3 text-sm"><label className="flex flex-1 items-center gap-2"><input type="checkbox" checked={selected} onChange={(event) => setSelectionOverrides((current) => ({ ...current, [item.question.id]: event.target.checked }))} />{item.position}. {item.question.text} <span className="text-xs text-slate-500">({item.question.type})</span></label><input aria-label={`Marks override for question ${item.question.id}`} type="number" min="0.01" step="0.01" placeholder={`Default ${item.question.marks}`} value={marksOverrides[item.question.id] ?? item.marks_override ?? ""} onChange={(event) => setMarksOverrides((current) => ({ ...current, [item.question.id]: event.target.value }))} className="h-8 w-32 border border-slate-200 px-2 text-xs" /></div>; })}</div>}
          <div className="space-y-2"><h3 className="text-sm font-semibold text-slate-800">Available bank questions</h3>{bankQuestions.map((question) => { const alreadyAttached = attachedResource.data?.some((item) => item.question.id === question.id) ?? false; const checked = selectionOverrides[question.id] ?? alreadyAttached; return <div key={question.id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 py-2 text-sm"><label className="flex flex-1 items-center gap-2"><input type="checkbox" checked={checked} onChange={(event) => setSelectionOverrides((current) => ({ ...current, [question.id]: event.target.checked }))} />{question.text}<span className="text-xs text-slate-500">({question.type} · {question.difficulty}{question.is_active ? "" : " · inactive"})</span></label><input aria-label={`Marks override for question ${question.id}`} type="number" min="0.01" step="0.01" placeholder={`Default ${question.marks}`} value={marksOverrides[question.id] ?? attachedResource.data?.find((item) => item.question.id === question.id)?.marks_override ?? ""} onChange={(event) => setMarksOverrides((current) => ({ ...current, [question.id]: event.target.value }))} className="h-8 w-32 border border-slate-200 px-2 text-xs" /></div>; })}{!bankResource.loading && bankQuestions.length === 0 && <p className="text-sm text-slate-500">No bank questions for this course. Add them in the <Link className="text-blue-700 underline" href="/teacher/questions">question bank</Link>.</p>}{bankPageData && (bankPageData.previous || bankPageData.next) && <div className="flex items-center justify-between border-t border-slate-100 pt-3"><button type="button" disabled={!bankPageData.previous || bankResource.loading} onClick={() => setBankPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Previous bank page</button><span className="text-xs text-slate-500">Page {bankPage}</span><button type="button" disabled={!bankPageData.next || bankResource.loading} onClick={() => setBankPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Next bank page</button></div>}</div>
        </section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Dynamic question rules</h2><p className="mt-1 text-xs text-slate-500">Rules select matching questions from the course bank for each attempt.</p></div>{rulesDraft === null ? <button type="button" onClick={() => setRulesDraft(quiz.rules.map((rule) => ({ ...rule })))} className="border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Edit rules</button> : <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void saveRules()} className="bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Save rules</button><button type="button" onClick={() => setRulesDraft(null)} className="border border-slate-300 px-3 py-2 text-sm text-slate-700">Cancel</button></div>}</div>{(rulesDraft ?? quiz.rules).map((rule, index) => <div key={rule.id ?? index} className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-5"><label className="text-xs text-slate-600">Difficulty<select disabled={rulesDraft === null} value={rule.difficulty} onChange={(event) => setRulesDraft((current) => current?.map((row, i) => i === index ? { ...row, difficulty: event.target.value } : row) ?? null)} className="mt-1 h-9 w-full border border-slate-200 bg-white px-2"><option value="">Any</option>{["easy", "medium", "hard"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs text-slate-600">Topic<input disabled={rulesDraft === null} value={rule.topic} onChange={(event) => setRulesDraft((current) => current?.map((row, i) => i === index ? { ...row, topic: event.target.value } : row) ?? null)} className="mt-1 h-9 w-full border border-slate-200 px-2" /></label><label className="text-xs text-slate-600">Tag<input disabled={rulesDraft === null} value={rule.tag} onChange={(event) => setRulesDraft((current) => current?.map((row, i) => i === index ? { ...row, tag: event.target.value } : row) ?? null)} className="mt-1 h-9 w-full border border-slate-200 px-2" /></label><label className="text-xs text-slate-600">Count<input disabled={rulesDraft === null} type="number" min="1" max="200" value={rule.count} onChange={(event) => setRulesDraft((current) => current?.map((row, i) => i === index ? { ...row, count: Number(event.target.value) } : row) ?? null)} className="mt-1 h-9 w-full border border-slate-200 px-2" /></label><div className="flex items-end gap-2"><label className="flex-1 text-xs text-slate-600">Marks override<input disabled={rulesDraft === null} type="number" min="0.01" step="0.01" value={rule.marks_override ?? ""} onChange={(event) => setRulesDraft((current) => current?.map((row, i) => i === index ? { ...row, marks_override: event.target.value || null } : row) ?? null)} className="mt-1 h-9 w-full border border-slate-200 px-2" /></label>{rulesDraft && <button type="button" aria-label="Remove rule" onClick={() => setRulesDraft((current) => current?.filter((_, i) => i !== index) ?? null)} className="mb-1 p-2 text-rose-700"><Trash2 className="h-4 w-4" /></button>}</div></div>)}{rulesDraft && <button type="button" onClick={() => setRulesDraft((current) => [...(current ?? []), { difficulty: "", topic: "", tag: "", count: 1, marks_override: null }])} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700"><Plus className="h-4 w-4" />Add rule</button>}</section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Analytics</h2><p className="text-xs text-slate-500">Aggregate performance and per-question results.</p></div><button type="button" disabled={analyticsResource.loading} onClick={() => void loadAnalytics()} className="inline-flex items-center gap-2 border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><BarChart3 className="h-4 w-4" />{analyticsResource.loading ? "Loading…" : "Load analytics"}</button></div><RequestNotice loading={analyticsResource.loading} error={analyticsResource.error} />{showAnalytics && analyticsResource.data && <><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["Graded attempts", analyticsResource.data.attempts_graded], ["Learners", analyticsResource.data.learners], ["Average score", analyticsResource.data.average_percent === null ? "—" : `${analyticsResource.data.average_percent}%`], ["Pass rate", analyticsResource.data.pass_rate === null ? "—" : `${analyticsResource.data.pass_rate}%`], ["Pending grading", analyticsResource.data.pending_manual_grading], ["Flagged attempts", analyticsResource.data.flagged_attempts], ["Average duration", analyticsResource.data.average_seconds === null ? "—" : `${Math.floor(analyticsResource.data.average_seconds / 60)}m ${analyticsResource.data.average_seconds % 60}s`]].map(([label, value]) => <div key={label} className="border border-slate-100 bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-900">{value}</p></div>)}</div><div className="grid gap-4 lg:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold">Score distribution</h3>{Object.entries(analyticsResource.data.distribution).map(([bucket, count]) => <p key={bucket} className="flex justify-between border-t border-slate-100 py-1 text-sm"><span>{bucket}%</span><span>{count}</span></p>)}</div><div><h3 className="mb-2 text-sm font-semibold">Question performance</h3>{analyticsResource.data.questions.map((question) => <p key={question.question} className="flex flex-wrap justify-between border-t border-slate-100 py-1 text-xs"><span>Question #{question.question} · {question.correct_rate ?? "—"}% correct</span><span>{question.answered}/{question.shown} answered · avg {question.avg_marks ?? "—"}</span></p>)}</div></div></>}</section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Attempts</h2><p className="text-xs text-slate-500">Inspect learners, grading status, and suspicious-activity indicators.</p></div><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void exportAttempts("csv")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" />CSV</button><button type="button" disabled={busy} onClick={() => void exportAttempts("xlsx")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" />XLSX</button></div></div>
          <div className="grid gap-2 md:grid-cols-5"><input value={attemptQuery} onChange={(event) => { setAttemptQuery(event.target.value); setAttemptPage(1); }} placeholder="Learner name or email" className="h-9 border border-slate-200 px-3 text-sm" /><select value={attemptStatus} onChange={(event) => { setAttemptStatus(event.target.value); setAttemptPage(1); }} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="">All statuses</option>{["in_progress", "submitted", "auto_submitted", "graded", "reset"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><select value={passed} onChange={(event) => { setPassed(event.target.value); setAttemptPage(1); }} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="">Pass: all</option><option value="true">Passed</option><option value="false">Not passed</option></select><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={manualOnly} onChange={(event) => { setManualOnly(event.target.checked); setAttemptPage(1); }} />Needs grading</label><label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={flaggedOnly} onChange={(event) => { setFlaggedOnly(event.target.checked); setAttemptPage(1); }} />Flagged</label></div>
          <RequestNotice loading={attemptsResource.loading} error={attemptsResource.error} /><div className="divide-y divide-slate-100">{attempts.map((attempt) => <div key={attempt.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-medium text-slate-900">{attempt.user_name} · {attempt.user_email}</p><p className="text-xs capitalize text-slate-500">Attempt #{attempt.number} · {attempt.status.replaceAll("_", " ")} · {attempt.score ?? "—"}/{attempt.max_score}{attempt.flag_count ? ` · ${attempt.flag_count} flags` : ""}</p></div><Link href={`/teacher/attempts/${attempt.id}`} className="border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-800">{attempt.needs_manual_grading ? "Grade attempt" : "Inspect attempt"}</Link></div>)}</div>{!attemptsResource.loading && !attemptsResource.error && attempts.length === 0 && <p className="text-sm text-slate-500">No attempts match these filters.</p>}
          {attemptPageData && (attemptPageData.previous || attemptPageData.next) && <div className="flex items-center justify-between border-t border-slate-100 pt-3"><button type="button" disabled={!attemptPageData.previous || attemptsResource.loading} onClick={() => setAttemptPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {attemptPage}</span><button type="button" disabled={!attemptPageData.next || attemptsResource.loading} onClick={() => setAttemptPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Next</button></div>}
        </section>
      </>}
    </div>
  );
}
