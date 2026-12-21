"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Trophy } from "lucide-react";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { DonutPieChart, VerticalBarChart } from "@/components/student/QuizAnalyticsCharts";

type QuizComparison = {
  quiz: number;
  attempts: { number: number; percent: string; passed: boolean; submitted_at: string }[];
  best_percent: string | null;
  latest_percent: string | null;
  improvement: string | null;
  cohort_size: number;
  cohort_average_percent: string | null;
  percentile: number | null;
};

export default function QuizComparisonPage() {
  const { id } = useParams<{ id: string }>();
  const resource = useApiResource<QuizComparison>(`/quizzes/${id}/compare/`);
  const comparison = resource.data?.quiz === Number(id) ? resource.data : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/student/quizzes" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to quizzes
      </Link>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Assessment insights</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Quiz score comparison</h1>
        <p className="mt-1 text-slate-600">Review your graded attempts and compare your best result with privacy-protected cohort statistics.</p>
      </header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {comparison && (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Best score", value: comparison.best_percent === null ? "—" : `${comparison.best_percent}%` },
              { label: "Latest score", value: comparison.latest_percent === null ? "—" : `${comparison.latest_percent}%` },
              { label: "Change between first and latest", value: comparison.improvement === null ? "—" : `${Number(comparison.improvement) > 0 ? "+" : ""}${comparison.improvement}%` },
              { label: "Your percentile", value: comparison.percentile === null ? "Unavailable" : `${comparison.percentile}%` },
            ].map((item) => (
              <article key={item.label} className="border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="mt-1 font-heading text-xl font-bold text-slate-900">{item.value}</p>
              </article>
            ))}
          </section>
          <section className="grid gap-6 lg:grid-cols-2">
            <VerticalBarChart
              title="Score Progression Across Attempts"
              subtitle="Your percentage score per attempt"
              referenceLine={comparison.cohort_average_percent !== null ? Math.round(Number(comparison.cohort_average_percent)) : null}
              referenceLabel="Cohort Avg"
              items={comparison.attempts.map((a) => ({
                label: `#${a.number}`,
                value: Math.round(Number(a.percent)),
                maxValue: 100,
                color: a.passed ? "#059669" : "#f59e0b",
                hint: `Attempt #${a.number}: ${a.percent}%`,
              }))}
            />
            <DonutPieChart
              title="Pass vs Retry Attempts"
              subtitle="Summary of your graded attempts on this quiz"
              centerValue={comparison.best_percent !== null ? `${comparison.best_percent}%` : "—"}
              centerLabel="Best Score"
              slices={[
                { label: "Passed", value: comparison.attempts.filter((a) => a.passed).length, color: "#059669" },
                { label: "Not Passed", value: comparison.attempts.filter((a) => !a.passed).length, color: "#f43f5e" },
              ]}
            />
          </section>
          <section className="border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Graded attempts</h2>
              <p className="mt-1 text-sm text-slate-500">Cohort size: {comparison.cohort_size}</p>
            </div>
            {comparison.cohort_average_percent === null && <p className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm text-slate-600">Cohort comparison is hidden until enough learners have graded results.</p>}
            {comparison.cohort_average_percent !== null && <p className="border-b border-slate-100 px-5 py-3 text-sm text-slate-600">Cohort average: <strong className="text-slate-900">{comparison.cohort_average_percent}%</strong></p>}
            {comparison.attempts.length > 0 ? (
              <ol className="divide-y divide-slate-100">
                {comparison.attempts.map((attempt) => (
                  <li key={attempt.number} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="flex items-center gap-3"><Trophy className={`h-4 w-4 ${attempt.passed ? "text-emerald-600" : "text-slate-400"}`} /><div><p className="font-medium text-slate-900">Attempt #{attempt.number}</p><p className="text-xs text-slate-500">{new Date(attempt.submitted_at).toLocaleString()}</p></div></div>
                    <p className="text-sm font-semibold text-slate-800">{attempt.percent}% · {attempt.passed ? "Passed" : "Not passed"}</p>
                  </li>
                ))}
              </ol>
            ) : <p className="p-5 text-sm text-slate-600">No graded attempts are available for comparison yet.</p>}
          </section>
        </>
      )}
    </div>
  );
}
