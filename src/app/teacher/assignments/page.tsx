"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Send, Upload, CheckCircle2, FileText } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string };
type AssignmentRow = {
  id: number;
  title: string;
  instructions: string;
  due_at: string | null;
  total_marks: string;
  is_published: boolean;
  submission_count: number;
  attachments: { id: number; original_name: string; url: string }[];
};
type SubmissionRow = {
  id: number;
  user_name: string;
  user_email: string;
  status: string;
  is_late: boolean;
  submitted_at: string;
  marks: string | null;
  total_marks: string;
  text: string;
  link_url: string;
  files: { id: number; name: string; url: string }[];
};

export default function TeacherAssignmentsPage() {
  const coursesRes = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = useMemo(() => listResults(coursesRes.data ?? []), [coursesRes.data]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const courseId = selectedCourseId ?? courses[0]?.id ?? null;

  const assignmentsRes = useApiResource<Page<AssignmentRow> | AssignmentRow[]>(
    courseId ? `/teacher/courses/${courseId}/assignments/` : null,
  );
  const assignments = useMemo(() => listResults(assignmentsRes.data ?? []), [assignmentsRes.data]);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);
  const submissionsRes = useApiResource<Page<SubmissionRow> | SubmissionRow[]>(
    selectedAssignmentId ? `/teacher/assignments/${selectedAssignmentId}/submissions/` : null,
  );
  const submissions = listResults(submissionsRes.data ?? []);

  const [form, setForm] = useState({ title: "", instructions: "", total_marks: "100", due_at: "" });
  const [gradeMap, setGradeMap] = useState<Record<number, { marks: string; feedback: string }>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  async function createAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !form.title.trim()) return;
    setNotice("");
    setBusy(true);
    try {
      await request(`/teacher/courses/${courseId}/assignments/`, {
        method: "POST",
        body: {
          title: form.title.trim(),
          instructions: form.instructions.trim() || "Complete and submit your work.",
          total_marks: form.total_marks || "100",
          ...(form.due_at ? { due_at: new Date(form.due_at).toISOString() } : {}),
        },
      });
      setForm({ title: "", instructions: "", total_marks: "100", due_at: "" });
      setNotice("Assignment created.");
      await assignmentsRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to create assignment.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(a: AssignmentRow) {
    setNotice("");
    setActionError("");
    const action = a.is_published ? "unpublish" : "publish";
    setActionBusy(`publish-${a.id}`);
    try {
      await request(`/teacher/assignments/${a.id}/actions/${action}/`, { method: "POST", body: {} });
      setNotice(`Assignment ${action}ed.`);
      await assignmentsRes.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : `Unable to ${action} assignment.`);
    } finally {
      setActionBusy(null);
    }
  }

  async function uploadAttachment(assignmentId: number, file?: File) {
    if (!file) return;
    setNotice("");
    setActionError("");
    setActionBusy(`upload-${assignmentId}`);
    const fd = new FormData();
    fd.append("file", file);
    try {
      await request(`/teacher/assignments/${assignmentId}/attachments/`, { method: "POST", body: fd });
      setNotice(`Attached ${file.name}.`);
      await assignmentsRes.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : `Unable to upload ${file.name}.`);
    } finally {
      setActionBusy(null);
    }
  }

  async function gradeSubmission(sub: SubmissionRow) {
    const entry = gradeMap[sub.id];
    if (!entry?.marks) return;
    setNotice("");
    try {
      await request(`/teacher/submissions/${sub.id}/grade/`, {
        method: "POST",
        body: { marks: entry.marks, feedback: entry.feedback ?? "" },
      });
      setNotice(`Graded ${sub.user_name}'s submission.`);
      await submissionsRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to grade submission.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Assignments & Grading</h1>
          <p className="mt-1 text-slate-600">Create assignments, attach briefs/PDFs, and grade student submissions.</p>
        </div>
        <select
          value={courseId ?? ""}
          onChange={(e) => {
            setSelectedCourseId(Number(e.target.value));
            setSelectedAssignmentId(null);
          }}
          className="h-10 border border-slate-200 bg-white px-3 text-sm"
        >
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>

      {notice && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">{actionError}</p>}
      <RequestNotice loading={coursesRes.loading || assignmentsRes.loading} error={coursesRes.error ?? assignmentsRes.error} />

      <form onSubmit={createAssignment} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-4">
        <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Assignment title" required className="h-10 border border-slate-200 px-3 text-sm sm:col-span-2" />
        <input type="number" min="1" value={form.total_marks} onChange={(e) => setForm((p) => ({ ...p, total_marks: e.target.value }))} placeholder="Total marks" className="h-10 border border-slate-200 px-3 text-sm" />
        <input type="datetime-local" value={form.due_at} onChange={(e) => setForm((p) => ({ ...p, due_at: e.target.value }))} className="h-10 border border-slate-200 px-3 text-sm" />
        <textarea rows={2} value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} placeholder="Assignment instructions..." className="border border-slate-200 p-2 text-sm sm:col-span-3" />
        <button type="submit" disabled={busy || !courseId} className="inline-flex h-10 items-center justify-center gap-1.5 self-end bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          <Plus className="h-4 w-4" /> Create Assignment
        </button>
      </form>

      <div className="space-y-3">
        {assignments.map((a) => (
          <div key={a.id} className="border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">{a.title}</h2>
                <p className="text-xs text-slate-500">
                  Max marks: {a.total_marks} · Submissions: {a.submission_count} · {a.is_published ? "Published" : "Draft"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className={`border border-slate-200 px-3 py-1.5 font-medium text-slate-700 ${actionBusy ? "cursor-wait opacity-60" : "cursor-pointer hover:bg-slate-50"}`}>
                  <Upload className="mr-1 inline h-3.5 w-3.5" /> {actionBusy === `upload-${a.id}` ? "Uploading..." : "Attach PDF/File"}
                  <input
                    type="file"
                    className="hidden"
                    disabled={Boolean(actionBusy)}
                    onChange={(e) => {
                      const input = e.currentTarget;
                      void uploadAttachment(a.id, input.files?.[0]).finally(() => {
                        input.value = "";
                      });
                    }}
                  />
                </label>
                <button type="button" disabled={Boolean(actionBusy)} onClick={() => void togglePublish(a)} className="border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60">
                  <Send className="mr-1 inline h-3.5 w-3.5" /> {actionBusy === `publish-${a.id}` ? "Saving..." : a.is_published ? "Unpublish" : "Publish"}
                </button>
                <Link href={`/teacher/assignments/${a.id}`} className="border border-blue-200 px-3 py-1.5 font-semibold text-blue-800">Manage</Link>
                <button type="button" onClick={() => setSelectedAssignmentId(selectedAssignmentId === a.id ? null : a.id)} className="bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800">
                  {selectedAssignmentId === a.id ? "Hide Submissions" : "View Submissions"}
                </button>
              </div>
            </div>
            {a.attachments?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {a.attachments.map((att) => (
                  <a key={att.id} href={att.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-blue-700 hover:underline">
                    <FileText className="h-3.5 w-3.5" /> {att.original_name}
                  </a>
                ))}
              </div>
            )}

            {selectedAssignmentId === a.id && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <RequestNotice loading={submissionsRes.loading} error={submissionsRes.error} />
                {submissions.length === 0 ? (
                  <p className="text-sm text-slate-500">No submissions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {submissions.map((sub) => {
                      const entry = gradeMap[sub.id] ?? { marks: sub.marks ?? "", feedback: "" };
                      return (
                        <div key={sub.id} className="border border-slate-200 bg-slate-50 p-4 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-slate-900">{sub.user_name} ({sub.user_email})</p>
                            <span className="text-xs uppercase text-slate-500">{sub.status} {sub.is_late ? "· Late" : ""}</span>
                          </div>
                          {sub.text && <p className="mt-2 text-slate-700">{sub.text}</p>}
                          {sub.link_url && <a href={sub.link_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-blue-700 underline">{sub.link_url}</a>}
                          {sub.files?.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {sub.files.map((f) => (
                                <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="border border-slate-200 bg-white px-2.5 py-1 text-xs text-blue-700 hover:underline">
                                  {f.name}
                                </a>
                              ))}
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <input
                              type="number"
                              step="0.5"
                              placeholder={`Marks / ${sub.total_marks}`}
                              value={entry.marks}
                              onChange={(e) => setGradeMap((p) => ({ ...p, [sub.id]: { ...entry, marks: e.target.value } }))}
                              className="h-9 w-36 border border-slate-200 bg-white px-2.5 text-sm"
                            />
                            <input
                              placeholder="Feedback"
                              value={entry.feedback}
                              onChange={(e) => setGradeMap((p) => ({ ...p, [sub.id]: { ...entry, feedback: e.target.value } }))}
                              className="h-9 flex-1 border border-slate-200 bg-white px-2.5 text-sm"
                            />
                            <button type="button" onClick={() => void gradeSubmission(sub)} className="inline-flex h-9 items-center gap-1 bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Save Grade
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
