"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Clock3, PlayCircle, RotateCcw, Trophy } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { DonutPieChart, VerticalBarChart } from "@/components/student/QuizAnalyticsCharts";

type Quiz = {
  id: number;
  course: number;
  course_title: string;
  title: string;
  kind: string;
  duration_minutes: number | null;
  question_count: number;
  attempts_used: number;
  attempts_left: number | null;
  best_percent: string | null;
  passed: boolean;
  open_attempt: number | null;
  can_start: boolean;
  blocked_reason: { message: string } | null;
};
type AttemptSummary = { id: number; status: string };

const badge = (quiz: Quiz) => quiz.open_attempt
  ? "bg-blue-50 text-blue-700"
  : quiz.passed
    ? "bg-emerald-50 text-emerald-700"
    : quiz.attempts_used
      ? "bg-amber-50 text-amber-700"
      : "bg-slate-100 text-slate-600";

export default function QuizzesPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useApiResource<Page<Quiz> | Quiz[]>("/quizzes/");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const quizzes = listResults(data ?? []);
  const completed = quizzes.filter((quiz) => quiz.attempts_used > 0 && !quiz.open_attempt).length;
  const pending = quizzes.filter((quiz) => quiz.can_start && !quiz.open_attempt).length;
  const scored = quizzes.filter((quiz) => quiz.best_percent !== null);
  const passedCount = quizzes.filter((quiz) => quiz.passed).length;
  const retryCount = quizzes.filter((quiz) => quiz.attempts_used > 0 && !quiz.passed && !quiz.open_attempt).length;
  const notAttemptedCount = quizzes.filter((quiz) => quiz.attempts_used === 0).length;
  const average = scored.length
    ? `${(scored.reduce((total, quiz) => total + Number(quiz.best_percent), 0) / scored.length).toFixed(1)}%`
    : "—";

  async function openAttempt(quiz: Quiz) {
    setBusyId(quiz.id);
    setActionError("");
    try {
      const attempt = quiz.open_attempt
        ? { id: quiz.open_attempt }
        : await request<{ id: number }>(`/quizzes/${quiz.id}/attempts/`, { method: "POST" });
      router.push(`/student/quizzes/attempt/${attempt.id}`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to start this quiz.");
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  async function viewLatestResult(quiz: Quiz) {
    setBusyId(quiz.id);
    setActionError("");
    try {
      const attempts = await request<AttemptSummary[]>(`/quizzes/${quiz.id}/attempts/`);
      const attempt = attempts.find((item) => item.status !== "in_progress" && item.status !== "reset");
      if (!attempt) {
        setActionError("There is no submitted result for this quiz yet.");
        return;
      }
      router.push(`/student/quizzes/attempt/${attempt.id}`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to load quiz results.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Quizzes &amp; Tests</h1>
        <p className="mt-1 text-slate-600">Attempt quizzes, review results, and prepare for your certification tests.</p>
      </div>
      <RequestNotice loading={loading} error={error} />
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Quizzes", value: loading ? "—" : quizzes.length, icon: ClipboardCheck, color: "text-emerald-600 bg-emerald-50" },
          { label: "Attempted", value: loading ? "—" : completed, icon: Trophy, color: "text-blue-600 bg-blue-50" },
          { label: "Average Score", value: loading ? "—" : average, icon: Trophy, color: "text-amber-600 bg-amber-50" },
          { label: "Available", value: loading ? "—" : pending, icon: Clock3, color: "text-slate-600 bg-slate-100" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-none border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-3"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-none ${stat.color}`}><Icon className="h-5 w-5" /></span><div><p className="text-xs text-slate-500">{stat.label}</p><p className="font-heading text-lg font-bold text-slate-900">{stat.value}</p></div></div>
            </div>
          );
        })}
      </div>
      {!loading && quizzes.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <DonutPieChart
            title="Quiz Status Breakdown"
            subtitle="Your progress across all available quizzes & exams"
            centerValue={average}
            centerLabel="Avg Score"
            slices={[
              { label: "Passed", value: passedCount, color: "#059669" },
              { label: "Attempted (Needs Retry)", value: retryCount, color: "#f59e0b" },
              { label: "Not Attempted", value: notAttemptedCount, color: "#cbd5e1" },
            ]}
          />
          <VerticalBarChart
            title="Score Performance by Quiz"
            subtitle="Best percentage achieved across attempted quizzes"
            items={scored.slice(0, 8).map((q) => ({
              label: q.title.length > 10 ? `${q.title.slice(0, 10)}…` : q.title,
              value: Math.round(Number(q.best_percent ?? 0)),
              maxValue: 100,
              color: q.passed ? "#059669" : "#f59e0b",
              hint: `${q.title}: ${q.best_percent}%`,
            }))}
          />
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {quizzes.map((quiz) => {
          const status = quiz.open_attempt ? "In Progress" : quiz.passed ? "Passed" : quiz.attempts_used ? "Attempted" : "Not Attempted";
          return (
            <article key={quiz.id} className="rounded-none border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="font-heading text-base font-semibold text-slate-900">{quiz.title}</h2><p className="mt-1 text-sm text-slate-500">{quiz.course_title}</p></div>
                <span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${badge(quiz)}`}>{status}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600 sm:grid-cols-4">
                <div><p className="text-xs text-slate-400">Questions</p><p className="font-medium text-slate-800">{quiz.question_count}</p></div>
                <div><p className="text-xs text-slate-400">Duration</p><p className="font-medium text-slate-800">{quiz.duration_minutes ? `${quiz.duration_minutes} min` : "No limit"}</p></div>
                <div><p className="text-xs text-slate-400">Attempts</p><p className="font-medium text-slate-800">{quiz.attempts_used}{quiz.attempts_left === null ? " / unlimited" : ` / ${quiz.attempts_used + quiz.attempts_left}`}</p></div>
                <div><p className="text-xs text-slate-400">Best score</p><p className="font-medium text-slate-800">{quiz.best_percent ? `${quiz.best_percent}%` : "—"}</p></div>
              </div>
              {quiz.blocked_reason && !quiz.open_attempt && <p className="mt-3 text-xs text-amber-700">{quiz.blocked_reason.message}</p>}
              <div className="mt-5 flex gap-2">
                {(quiz.can_start || quiz.open_attempt) && (
                  <button type="button" disabled={busyId !== null} onClick={() => openAttempt(quiz)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-none bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                    {quiz.attempts_used ? <RotateCcw className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                    {busyId === quiz.id ? "Loading..." : quiz.open_attempt ? "Continue" : quiz.attempts_used ? "Retake" : "Start Quiz"}
                  </button>
                )}
                {quiz.attempts_used > 0 && (
                  <>
                    <button type="button" disabled={busyId !== null} onClick={() => viewLatestResult(quiz)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">View Results</button>
                    <Link href={`/student/quizzes/compare/${quiz.id}`} className="rounded-none border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">Compare</Link>
                  </>
                )}
              </div>
            </article>
          );
        })}
        {!loading && !error && quizzes.length === 0 && <p className="text-sm text-slate-500">No quizzes are available in your enrolled courses.</p>}
      </div>
    </div>
  );
}
