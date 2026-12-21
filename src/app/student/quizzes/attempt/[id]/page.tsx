"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { DonutPieChart, HorizontalBreakdownChart, VerticalBarChart } from "@/components/student/QuizAnalyticsCharts";

type Choice = { id: number; text: string };
type Snapshot = {
  text: string;
  type: string;
  image_url?: string;
  audio_url?: string;
  options?: Choice[];
  left?: Choice[];
  right?: string[];
  blanks?: number;
  max_length?: number;
};
type QuizQuestion = {
  position: number;
  type: string;
  marks?: string;
  marks_awarded?: string | null;
  is_correct?: boolean;
  question: Snapshot;
  answer: unknown;
  marked_for_review: boolean;
  feedback?: string;
};
type Attempt = {
  id: number;
  quiz: number;
  number: number;
  status: string;
  deadline_at: string | null;
  questions: QuizQuestion[];
  score?: string;
  percent?: string;
  passed?: boolean;
  pending_manual_grading?: boolean;
};
type AttemptPalette = {
  attempt: number;
  status: string;
  palette: { position: number; answered: boolean; marked_for_review: boolean }[];
  answered: number;
  marked_for_review: number;
  total: number;
};
type Answer = number | number[] | Record<string, string> | string[] | string | null;

function answerText(answer: unknown): string {
  return typeof answer === "string" ? answer : "";
}

function containsOption(answer: Answer, id: number) {
  return Array.isArray(answer) && answer.some((item: unknown) => item === id);
}

export default function QuizAttemptPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const attemptId = params.id;
  const { data: loadedAttempt, loading, error, setData } = useApiResource<Attempt>(`/attempts/${attemptId}/`);
  const paletteResource = useApiResource<AttemptPalette>(`/attempts/${attemptId}/palette/`);
  const attempt = loadedAttempt?.id === Number(attemptId) ? loadedAttempt : null;
  const palette = paletteResource.data?.attempt === Number(attemptId) ? paletteResource.data : null;
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [savedPosition, setSavedPosition] = useState<number | null>(null);

  function currentAnswer(question: QuizQuestion): Answer {
    return answers[question.position] ??
      (question.answer as Answer | null) ??
      null;
  }

  function changeAnswer(position: number, answer: Answer) {
    setAnswers((current) => ({ ...current, [position]: answer }));
    setSavedPosition(null);
  }

  async function saveAnswer(question: QuizQuestion) {
    setSaving(question.position);
    setActionError("");
    setSavedPosition(null);
    try {
      const answer = currentAnswer(question);
      const markedForReview = marked[question.position] ?? question.marked_for_review;
      await request(`/attempts/${attemptId}/answers/${question.position}/`, {
        method: "PUT",
        body: { answer, marked_for_review: markedForReview },
      });
      setSavedPosition(question.position);
      setData((current) => current ? {
        ...current,
        questions: current.questions.map((item) => item.position === question.position
          ? { ...item, answer, marked_for_review: markedForReview }
          : item),
      } : current);
      await paletteResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to save this answer.");
    } finally {
      setSaving(null);
    }
  }

  async function submitAttempt() {
    if (!window.confirm("Submit this attempt now? You may not be able to change answers afterward.")) return;
    setSubmitting(true);
    setActionError("");
    try {
      for (const question of attempt?.questions ?? []) {
        if (answers[question.position] !== undefined || marked[question.position] !== undefined) {
          await request(`/attempts/${attemptId}/answers/${question.position}/`, {
            method: "PUT",
            body: {
              answer: answers[question.position] ?? question.answer ?? null,
              marked_for_review: marked[question.position] ?? question.marked_for_review,
            },
          });
        }
      }
      await request<Attempt>(`/attempts/${attemptId}/submit/`, { method: "POST" });
      const result = await request<Attempt>(`/attempts/${attemptId}/result/`);
      setData(result);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to submit this attempt.");
    } finally {
      setSubmitting(false);
    }
  }

  const editable = attempt?.status === "in_progress";

  useEffect(() => {
    if (!editable) return;
    const record = (kind: "tab_blur" | "fullscreen_exit" | "copy" | "paste") => {
      void request<void>(`/attempts/${attemptId}/events/`, { method: "POST", body: { kind } })
        .catch((reason: unknown) => setActionError(reason instanceof Error ? reason.message : "Unable to record the assessment event."));
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") record("tab_blur");
    };
    const handleFullscreen = () => {
      if (!document.fullscreenElement) record("fullscreen_exit");
    };
    const handleCopy = () => record("copy");
    const handlePaste = () => record("paste");
    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("fullscreenchange", handleFullscreen);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("fullscreenchange", handleFullscreen);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
    };
  }, [attemptId, editable]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button type="button" onClick={() => router.push("/student/quizzes")} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to quizzes
      </button>
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Quiz attempt</h1>
        <p className="mt-1 text-slate-600">Attempt #{attempt?.number ?? "—"} · {attempt?.status ?? ""}</p>
      </div>
      <RequestNotice loading={loading} error={error} />
      {editable && <section className="sticky top-2 z-10 flex flex-wrap items-center gap-2 border border-slate-200 bg-white/95 p-3 shadow-sm"><span className="mr-2 text-xs font-semibold text-slate-700">Answer palette {palette ? `${palette.answered}/${palette.total} answered` : ""}</span>{paletteResource.error && <span role="alert" className="text-xs text-rose-700">{paletteResource.error}</span>}{(palette?.palette ?? []).map((item) => <button key={item.position} type="button" onClick={() => document.getElementById(`question-${item.position}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} aria-label={`Go to question ${item.position}${item.answered ? ", answered" : ", unanswered"}${item.marked_for_review ? ", marked for review" : ""}`} className={`h-8 min-w-8 border px-2 text-xs font-semibold ${item.marked_for_review ? "border-amber-400 bg-amber-50 text-amber-800" : item.answered ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"}`}>{item.position}</button>)}</section>}
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}

      {attempt && !editable && (() => {
        const qs = attempt.questions ?? [];
        const isSolved = (ans: unknown) =>
          ans !== null && ans !== undefined && ans !== "" && !(Array.isArray(ans) && ans.length === 0) &&
          !(typeof ans === "object" && !Array.isArray(ans) && Object.keys(ans as Record<string, unknown>).length === 0);
        const solvedCount = qs.filter((q) => isSolved(q.answer)).length;
        const skippedCount = qs.length - solvedCount;
        const hasGrading = qs.some((q) => typeof q.is_correct === "boolean");
        const correctCount = hasGrading ? qs.filter((q) => q.is_correct === true).length : 0;
        const incorrectCount = hasGrading ? qs.filter((q) => isSolved(q.answer) && q.is_correct === false).length : 0;
        const accuracyPct = solvedCount > 0 && hasGrading ? Math.round((correctCount / solvedCount) * 100) : 0;

        const typeMap = new Map<string, { label: string; solved: number; correct: number; total: number }>();
        qs.forEach((q) => {
          const cur = typeMap.get(q.type) ?? { label: q.type, solved: 0, correct: 0, total: 0 };
          cur.total += 1;
          if (isSolved(q.answer)) cur.solved += 1;
          if (q.is_correct === true) cur.correct += 1;
          typeMap.set(q.type, cur);
        });

        return (
          <div className="space-y-6">
            <section className="rounded-none border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  {attempt.status === "graded"
                    ? <p className="font-heading text-lg font-bold text-slate-900">Result: {attempt.percent}% · {attempt.passed ? "Passed" : "Not passed"}</p>
                    : <p className="font-heading text-lg font-bold text-slate-900">{attempt.pending_manual_grading ? "Submitted and awaiting instructor grading." : `Attempt status: ${attempt.status}`}</p>}
                  {attempt.status === "graded" && <p className="mt-1 text-sm text-slate-600">Score: {attempt.score}</p>}
                </div>
                <span className={`px-3 py-1 text-xs font-semibold ${attempt.passed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                  {solvedCount}/{qs.length} Solved
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Questions Solved</p>
                  <p className="mt-1 font-heading text-xl font-bold text-slate-900">{solvedCount} / {qs.length}</p>
                </div>
                <div className="border border-emerald-100 bg-emerald-50/60 p-3">
                  <p className="text-xs text-emerald-700">Correct Answers</p>
                  <p className="mt-1 font-heading text-xl font-bold text-emerald-800">{hasGrading ? correctCount : "—"}</p>
                </div>
                <div className="border border-rose-100 bg-rose-50/60 p-3">
                  <p className="text-xs text-rose-700">Incorrect / Skipped</p>
                  <p className="mt-1 font-heading text-xl font-bold text-rose-700">{hasGrading ? `${incorrectCount} / ${skippedCount}` : `— / ${skippedCount}`}</p>
                </div>
                <div className="border border-blue-100 bg-blue-50/60 p-3">
                  <p className="text-xs text-blue-700">Accuracy</p>
                  <p className="mt-1 font-heading text-xl font-bold text-blue-800">{hasGrading ? `${accuracyPct}%` : "Pending"}</p>
                </div>
              </div>
            </section>

            {hasGrading && (
              <div className="grid gap-6 lg:grid-cols-2">
                <DonutPieChart
                  title="Answer Accuracy Breakdown"
                  subtitle="Correct vs Incorrect vs Skipped questions"
                  centerValue={`${accuracyPct}%`}
                  centerLabel="Accuracy"
                  slices={[
                    { label: "Correct", value: correctCount, color: "#059669" },
                    { label: "Incorrect", value: incorrectCount, color: "#f43f5e" },
                    { label: "Skipped", value: skippedCount, color: "#cbd5e1" },
                  ]}
                />
                <VerticalBarChart
                  title="Question-by-Question Performance"
                  subtitle="Score per question (green = correct, red = incorrect, grey = skipped)"
                  items={qs.map((q) => {
                    const solved = isSolved(q.answer);
                    return {
                      label: `Q${q.position}`,
                      value: q.is_correct ? 100 : 0,
                      maxValue: 100,
                      color: q.is_correct ? "#059669" : solved ? "#f43f5e" : "#cbd5e1",
                      hint: `Q${q.position}: ${q.is_correct ? "Correct" : solved ? "Incorrect" : "Skipped"} (${q.marks_awarded ?? 0}/${q.marks ?? 1} marks)`,
                    };
                  })}
                />
                <div className="lg:col-span-2">
                  <HorizontalBreakdownChart
                    title="Accuracy by Question Type"
                    subtitle="How you performed across each question format"
                    rows={Array.from(typeMap.values())}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {attempt?.questions.map((question) => {
        const snapshot = question.question;
        const answer = currentAnswer(question);
        const options = snapshot.options ?? [];
        return (
          <section id={`question-${question.position}`} key={question.position} className="scroll-mt-24 rounded-none border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Question {question.position} · {question.type.replaceAll("_", " ")}</p><h2 className="mt-2 font-medium text-slate-900">{snapshot.text}</h2></div>
              <span className="whitespace-nowrap text-xs text-slate-500">{question.position} / {attempt.questions.length}</span>
            </div>
            {snapshot.image_url && <img src={snapshot.image_url} alt="" className="mt-4 max-h-80 max-w-full object-contain" />}
            {snapshot.audio_url && <audio controls src={snapshot.audio_url} className="mt-4 w-full" />}

            {editable && (
              <div className="mt-4 space-y-3">
                {["single", "true_false"].includes(question.type) && options.map((option) => (
                  <label key={option.id} className="flex items-center gap-3 rounded-none border border-slate-100 p-3 text-sm text-slate-700">
                    <input type="radio" name={`q-${question.position}`} checked={answer === option.id} onChange={() => changeAnswer(question.position, option.id)} />
                    {option.text}
                  </label>
                ))}
                {question.type === "multiple" && options.map((option) => {
                  const selected = containsOption(answer, option.id);
                  return <label key={option.id} className="flex items-center gap-3 rounded-none border border-slate-100 p-3 text-sm text-slate-700"><input type="checkbox" checked={selected} onChange={(event) => {
                    const selectedIds = Array.isArray(answer) ? answer.filter((item): item is number => typeof item === "number") : [];
                    changeAnswer(question.position, event.target.checked ? [...selectedIds, option.id] : selectedIds.filter((id) => id !== option.id));
                  }} />{option.text}</label>;
                })}
                {question.type === "ordering" && options.map((option, index) => {
                  const ordered = Array.isArray(answer) ? answer.filter((item): item is number => typeof item === "number") : options.map((item) => item.id);
                  const selectedId = ordered[index] ?? option.id;
                  return <label key={option.id} className="flex items-center gap-3 text-sm text-slate-700"><span className="w-24">{option.text}</span><select value={selectedId} onChange={(event) => {
                    const next = [...ordered];
                    next[index] = Number(event.target.value);
                    changeAnswer(question.position, next);
                  }} className="h-9 rounded-none border border-slate-200 bg-white px-2">
                    {options.map((choice) => <option key={choice.id} value={choice.id}>{choice.text}</option>)}
                  </select></label>;
                })}
                {question.type === "matching" && (snapshot.left ?? []).map((item) => {
                  const pairs = answer && typeof answer === "object" && !Array.isArray(answer) ? answer as Record<string, string> : {};
                  return <label key={item.id} className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2 sm:items-center"><span>{item.text}</span><select value={pairs[String(item.id)] ?? ""} onChange={(event) => changeAnswer(question.position, { ...pairs, [String(item.id)]: event.target.value })} className="h-9 rounded-none border border-slate-200 bg-white px-2"><option value="">Select a match</option>{(snapshot.right ?? []).map((right) => <option key={right} value={right}>{right}</option>)}</select></label>;
                })}
                {question.type === "fill_blank" && Array.from({ length: snapshot.blanks ?? 1 }, (_, index) => {
                  const values = Array.isArray(answer) ? answer.filter((item): item is string => typeof item === "string") : [];
                  return <label key={index} className="block text-sm text-slate-700">Blank {index + 1}<input value={values[index] ?? ""} onChange={(event) => {
                    const next = Array.from({ length: snapshot.blanks ?? 1 }, (_, i) => values[i] ?? "");
                    next[index] = event.target.value;
                    changeAnswer(question.position, next);
                  }} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3" /></label>;
                })}
                {["short", "long", "coding"].includes(question.type) && (
                  <textarea maxLength={snapshot.max_length ?? 5000} value={answerText(answer)} onChange={(event) => changeAnswer(question.position, event.target.value)} rows={question.type === "short" ? 2 : 5} className="w-full rounded-none border border-slate-200 p-3 text-sm" />
                )}
                <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={marked[question.position] ?? question.marked_for_review} onChange={(event) => {
                  setMarked((current) => ({ ...current, [question.position]: event.target.checked }));
                  setSavedPosition(null);
                }} /> Mark for review</label>
                <button type="button" disabled={saving !== null || submitting} onClick={() => saveAnswer(question)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  {saving === question.position ? "Saving..." : savedPosition === question.position ? "Saved" : "Save answer"}
                </button>
              </div>
            )}

            {!editable && (
              <div className="mt-4 space-y-2 text-sm text-slate-700">
                {Array.isArray(snapshot.options) && snapshot.options.map((option) => {
                  const selected = answer === option.id || containsOption(answer, option.id);
                  return <p key={option.id} className={selected ? "font-semibold text-slate-900" : "text-slate-500"}>{selected ? "Your answer: " : ""}{option.text}</p>;
                })}
                {typeof answer === "string" && <p className="whitespace-pre-wrap">{answer || "No answer provided."}</p>}
                {Array.isArray(answer) && !snapshot.options && <p>{answer.join(", ")}</p>}
                {answer && typeof answer === "object" && !Array.isArray(answer) && <p>{JSON.stringify(answer)}</p>}
                {attempt.status === "graded" && question.feedback && <p className="text-slate-600">Feedback: {question.feedback}</p>}
              </div>
            )}
          </section>
        );
      })}

      {editable && (
        <div className="flex justify-end">
          <button type="button" disabled={submitting || saving !== null} onClick={submitAttempt} className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            <Send className="h-4 w-4" /> {submitting ? "Submitting..." : "Submit attempt"}
          </button>
        </div>
      )}
      {attempt && attempt.status === "graded" && attempt.passed && <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Quiz passed</p>}
    </div>
  );
}
