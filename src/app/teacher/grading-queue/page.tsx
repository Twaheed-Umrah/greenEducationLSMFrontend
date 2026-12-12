"use client";

import Link from "next/link";
import { useState } from "react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string };
type Quiz = { id: number; title: string };
type QueueAttempt = {
  id: number;
  quiz_title: string;
  user_name: string;
  user_email: string;
  number: number;
  status: string;
  score: string | null;
  max_score: string | null;
  submitted_at: string | null;
};

export default function TeacherGradingQueuePage() {
  const [courseId, setCourseId] = useState("");
  const [quizId, setQuizId] = useState("");
  const [page, setPage] = useState(1);
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(coursesResource.data ?? []);
  const quizzesResource = useApiResource<Page<Quiz> | Quiz[]>(courseId ? `/teacher/courses/${courseId}/quizzes/` : null);
  const quizzes = listResults(quizzesResource.data ?? []);
  const params = new URLSearchParams({ page: String(page) });
  if (courseId) params.set("course", courseId);
  if (quizId) params.set("quiz", quizId);
  const queueResource = useApiResource<Page<QueueAttempt> | QueueAttempt[]>(`/teacher/grading-queue/?${params.toString()}`);
  const attempts = listResults(queueResource.data ?? []);
  const pageData = queueResource.data && !Array.isArray(queueResource.data) ? queueResource.data : null;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Assessments</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Manual grading queue</h1><p className="mt-1 text-slate-600">Quiz attempts waiting for a teacher to grade written, coding, or other manual responses.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); setQuizId(""); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Quiz<select value={quizId} onChange={(event) => { setQuizId(event.target.value); setPage(1); }} disabled={!courseId} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-50"><option value="">All quizzes</option>{quizzes.map((quiz) => <option key={quiz.id} value={quiz.id}>{quiz.title}</option>)}</select></label></section>
      <RequestNotice loading={coursesResource.loading || quizzesResource.loading || queueResource.loading} error={coursesResource.error || quizzesResource.error || queueResource.error} />
      <section className="divide-y divide-slate-100 border border-slate-200 bg-white">{attempts.map((attempt) => <article key={attempt.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><h2 className="font-semibold text-slate-900">{attempt.quiz_title}</h2><p className="mt-1 text-sm text-slate-600">{attempt.user_name} · {attempt.user_email} · Attempt #{attempt.number}</p><p className="mt-1 text-xs text-slate-500">Submitted {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : "—"} · Current score {attempt.score ?? "pending"} / {attempt.max_score ?? "—"}</p></div><Link href={`/teacher/attempts/${attempt.id}`} className="bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Review &amp; grade</Link></article>)}</section>
      {!queueResource.loading && !queueResource.error && attempts.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No attempts are awaiting manual grading.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || queueResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || queueResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
