"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Send, CheckCircle2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string };
type QuizRow = {
  id: number;
  title: string;
  kind: string;
  duration_minutes: number | null;
  pass_percent: number;
  is_published: boolean;
  question_count: number;
};
type QuestionRow = { id: number; text: string; type: string; marks: string };
type QueueRow = {
  id: number;
  quiz_title: string;
  user_name: string;
  user_email: string;
  score: string | null;
  max_score: string | null;
  status: string;
};

export default function TeacherQuizzesPage() {
  const coursesRes = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = useMemo(() => listResults(coursesRes.data ?? []), [coursesRes.data]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const courseId = selectedCourseId ?? courses[0]?.id ?? null;

  const quizzesRes = useApiResource<Page<QuizRow> | QuizRow[]>(
    courseId ? `/teacher/courses/${courseId}/quizzes/` : null,
  );
  const questionsRes = useApiResource<Page<QuestionRow> | QuestionRow[]>(
    courseId ? `/teacher/questions/?course=${courseId}` : null,
  );
  const queueRes = useApiResource<Page<QueueRow> | QueueRow[]>("/teacher/grading-queue/");

  const quizzes = listResults(quizzesRes.data ?? []);
  const questions = listResults(questionsRes.data ?? []);
  const queue = listResults(queueRes.data ?? []);

  const [quizForm, setQuizForm] = useState({ title: "", duration_minutes: "30", pass_percent: "60" });
  const [notice, setNotice] = useState("");

  async function createQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !quizForm.title.trim()) return;
    setNotice("");
    try {
      await request(`/teacher/courses/${courseId}/quizzes/`, {
        method: "POST",
        body: {
          title: quizForm.title.trim(),
          duration_minutes: Number(quizForm.duration_minutes) || 30,
          pass_percent: Number(quizForm.pass_percent) || 60,
        },
      });
      setQuizForm({ title: "", duration_minutes: "30", pass_percent: "60" });
      setNotice("Quiz created.");
      await quizzesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to create quiz.");
    }
  }

  async function attachAllQuestions(quizId: number) {
    if (!questions.length) return;
    setNotice("");
    try {
      await request(`/teacher/quizzes/${quizId}/questions/`, {
        method: "PUT",
        body: { questions: questions.map((q) => ({ question: q.id })) },
      });
      setNotice(`Attached ${questions.length} question(s) to quiz.`);
      await quizzesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to attach questions.");
    }
  }

  async function togglePublish(quiz: QuizRow) {
    const action = quiz.is_published ? "unpublish" : "publish";
    setNotice("");
    try {
      await request(`/teacher/quizzes/${quiz.id}/actions/${action}/`, { method: "POST", body: {} });
      setNotice(`Quiz ${action}ed.`);
      await quizzesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : `Unable to ${action} quiz.`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Quizzes & Question Bank</h1>
          <p className="mt-1 text-slate-600">Create quizzes, add bank questions, publish assessments, and review grading queue.</p>
        </div>
        <select value={courseId ?? ""} onChange={(e) => setSelectedCourseId(Number(e.target.value))} className="h-10 border border-slate-200 bg-white px-3 text-sm">
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}
      <RequestNotice loading={coursesRes.loading || quizzesRes.loading} error={coursesRes.error ?? quizzesRes.error} />

      <form onSubmit={createQuiz} className="space-y-3 border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-base font-bold text-slate-900">Create Quiz</h2>
        <input value={quizForm.title} onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))} placeholder="Quiz title" required className="h-10 w-full border border-slate-200 px-3 text-sm" />
        <div className="grid grid-cols-2 gap-3">
          <input type="number" min="1" value={quizForm.duration_minutes} onChange={(e) => setQuizForm((p) => ({ ...p, duration_minutes: e.target.value }))} placeholder="Duration (mins)" className="h-10 border border-slate-200 px-3 text-sm" />
          <input type="number" min="0" max="100" value={quizForm.pass_percent} onChange={(e) => setQuizForm((p) => ({ ...p, pass_percent: e.target.value }))} placeholder="Pass %" className="h-10 border border-slate-200 px-3 text-sm" />
        </div>
        <button type="submit" disabled={!courseId} className="inline-flex h-10 items-center gap-1.5 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Plus className="h-4 w-4" /> Create Quiz
        </button>
      </form>

      <div className="border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3 font-heading text-base font-bold text-slate-900">Course Quizzes ({quizzes.length})</div>
        <div className="divide-y divide-slate-100">
          {quizzes.map((q) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{q.title}</p>
                <p className="text-xs text-slate-500">
                  {q.question_count} questions · {q.duration_minutes ?? "No"} min · Pass {q.pass_percent}% · {q.is_published ? "Published" : "Draft"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button type="button" onClick={() => void attachAllQuestions(q.id)} className="border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
                  Sync Bank Questions ({questions.length})
                </button>
                <button type="button" onClick={() => void togglePublish(q)} className="bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700">
                  <Send className="mr-1 inline h-3.5 w-3.5" /> {q.is_published ? "Unpublish" : "Publish"}
                </button>
                <Link href={`/teacher/quizzes/${q.id}`} className="border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">Manage</Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-base font-bold text-slate-900">Manual Grading Queue ({queue.length})</h2>
        {queue.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No quiz attempts awaiting manual grading.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {queue.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>{a.quiz_title} — {a.user_name} ({a.user_email})</span>
                <Link href={`/teacher/attempts/${a.id}`} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-700 hover:underline"><CheckCircle2 className="h-3.5 w-3.5" /> {a.status} · Review</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
