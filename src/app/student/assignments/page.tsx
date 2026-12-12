"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, FileText, Upload, X } from "lucide-react";
import { request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Assignment = {
  id: number;
  course: number;
  course_title: string;
  title: string;
  due_at: string | null;
  total_marks: string;
  status: string;
  can_submit: boolean;
  submit_blocked_reason: string | null;
  marks: string | null;
  attempts_used: number;
  allow_resubmission: boolean;
};
type Submission = {
  id: number;
  status: string;
  text: string;
  link_url: string;
  submitted_at: string | null;
  marks: string | null;
  total_marks: string;
  feedback: string;
  files: { id: number; name: string; url: string }[];
};
type AssignmentDetail = Assignment & {
  instructions: string;
  allowed_extensions: string[];
  max_file_mb: number;
  allow_text: boolean;
  allow_link: boolean;
  allow_files: boolean;
  can_edit_latest: boolean;
  attachments: { id: number; name: string; url: string }[];
  submissions: Submission[];
};

const statusClass = (status: string) => {
  if (status === "graded") return "bg-emerald-50 text-emerald-700";
  if (status === "submitted" || status === "late") return "bg-blue-50 text-blue-700";
  if (status === "overdue") return "bg-rose-50 text-rose-700";
  return "bg-amber-50 text-amber-700";
};

export default function AssignmentsPage() {
  const { data, loading, error, reload } = useApiResource<Page<Assignment> | Assignment[]>("/assignments/");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const assignments = Array.isArray(data) ? data : data?.results ?? [];
  const detailResource = useApiResource<AssignmentDetail>(
    selectedId ? `/assignments/${selectedId}/` : "",
    true,
    Boolean(selectedId),
  );
  const latestSubmission = detailResource.data?.submissions.at(-1);
  const pendingCount = assignments.filter((assignment) => assignment.status === "pending" || assignment.status === "overdue").length;
  const gradedCount = assignments.filter((assignment) => assignment.status === "graded").length;

  function openAssignment(assignment: Assignment) {
    setSelectedId(assignment.id);
    setText("");
    setLink("");
    setFiles([]);
    setActionError("");
    setActionMessage("");
  }

  async function submitAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const body = new FormData();
      body.append("text", text ?? latestSubmission?.text ?? "");
      body.append("link", link ?? latestSubmission?.link_url ?? "");
      files.forEach((file) => body.append("files", file));
      const editable = Boolean(detailResource.data?.can_edit_latest && latestSubmission);
      await request<Submission>(
        editable
          ? `/assignments/${selectedId}/submissions/${latestSubmission?.id}/`
          : `/assignments/${selectedId}/submissions/`,
        { method: editable ? "PATCH" : "POST", body },
      );
      setActionMessage("Your work was submitted.");
      setFiles([]);
      await Promise.all([detailResource.reload(), reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to submit this assignment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Assignments</h1>
          <p className="mt-1 text-slate-600">View instructions, submit your work, and track grades and feedback.</p>
        </div>
        <div className="flex gap-2 text-sm"><span className="rounded-none bg-amber-50 px-3 py-1 font-medium text-amber-700">{pendingCount} Pending</span><span className="rounded-none bg-emerald-50 px-3 py-1 font-medium text-emerald-700">{gradedCount} Graded</span></div>
      </div>
      <RequestNotice loading={loading} error={error} />
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Assignment</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Due Date</th><th className="px-5 py-3 font-medium">Marks</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((assignment) => (
                <tr key={assignment.id} className="hover:bg-slate-50/50">
                  <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-emerald-50 text-emerald-700"><FileText className="h-4 w-4" /></span><span className="font-medium text-slate-900">{assignment.title}</span></div></td>
                  <td className="px-5 py-4 text-slate-600">{assignment.course_title}</td>
                  <td className="px-5 py-4 text-slate-600">{assignment.due_at ? <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{new Date(assignment.due_at).toLocaleDateString()}</span> : "No deadline"}</td>
                  <td className="px-5 py-4 text-slate-700">{assignment.marks ? `${assignment.marks} / ${assignment.total_marks}` : assignment.total_marks}</td>
                  <td className="px-5 py-4"><span className={`inline-flex rounded-none px-2.5 py-1 text-xs font-semibold ${statusClass(assignment.status)}`}>{assignment.status.replaceAll("_", " ")}</span></td>
                  <td className="px-5 py-4 text-right"><button type="button" onClick={() => openAssignment(assignment)} className={`inline-flex items-center gap-1.5 rounded-none px-3 py-1.5 text-xs font-semibold ${assignment.can_submit ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-slate-200 text-slate-700 hover:bg-slate-50"}`}>{assignment.can_submit ? <Upload className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{assignment.can_submit ? "View / Submit" : "View feedback"}</button></td>
                </tr>
              ))}
              {assignments.length === 0 && !loading && !error && <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No assignments are available in your enrolled courses.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex items-start gap-3 rounded-none border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800"><AlertCircle className="mt-0.5 h-4 w-4 flex-none" /><p>Submit assignments before the due date to avoid late penalties. Available submission options depend on the assignment instructions.</p></div>

      {selectedId && (
        <div role="dialog" aria-modal="true" aria-label="Assignment details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-none bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-heading text-lg font-bold text-slate-900">{detailResource.data?.title ?? "Assignment details"}</h2><p className="text-sm text-slate-500">{detailResource.data?.course_title}</p></div>
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Close assignment details" className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>
            {detailResource.data && (
              <>
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{detailResource.data.instructions || "No additional instructions."}</p>
                {detailResource.data.attachments.map((attachment) => <a key={attachment.id} href={attachment.url} target="_blank" rel="noreferrer" className="mt-2 block text-sm font-medium text-blue-700 hover:underline">{attachment.name}</a>)}
                {latestSubmission && (
                  <div className="mt-5 border border-slate-100 p-4">
                    <p className="font-semibold text-slate-900">Latest submission · {latestSubmission.status}</p>
                    <p className="mt-1 text-sm text-slate-600">{latestSubmission.submitted_at ? new Date(latestSubmission.submitted_at).toLocaleString() : "Not submitted"}</p>
                    {latestSubmission.text && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{latestSubmission.text}</p>}
                    {latestSubmission.link_url && <a href={latestSubmission.link_url} target="_blank" rel="noreferrer" className="mt-2 block text-sm text-blue-700 hover:underline">{latestSubmission.link_url}</a>}
                    {latestSubmission.marks !== null && <p className="mt-2 text-sm font-medium text-slate-900">Grade: {latestSubmission.marks} / {latestSubmission.total_marks}</p>}
                    {latestSubmission.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">Feedback: {latestSubmission.feedback}</p>}
                    {latestSubmission.files.map((file) => <a key={file.id} href={file.url} target="_blank" rel="noreferrer" className="mt-2 block text-sm text-blue-700 hover:underline">{file.name}</a>)}
                  </div>
                )}
                {detailResource.data.can_submit && (
                  <form onSubmit={submitAssignment} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                    <h3 className="font-semibold text-slate-900">{latestSubmission ? "Update submission" : "Submit your work"}</h3>
                    {detailResource.data.allow_text && <label className="block text-sm font-medium text-slate-700">Written response<textarea value={text ?? latestSubmission?.text ?? ""} onChange={(event) => setText(event.target.value)} rows={4} maxLength={60000} className="mt-1 w-full rounded-none border border-slate-200 p-3 text-sm" /></label>}
                    {detailResource.data.allow_link && <label className="block text-sm font-medium text-slate-700">Project link<input type="url" value={link ?? latestSubmission?.link_url ?? ""} onChange={(event) => setLink(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3 text-sm" /></label>}
                    {detailResource.data.allow_files && <label className="block text-sm font-medium text-slate-700">Upload files (up to {detailResource.data.max_file_mb} MB each)<input type="file" multiple accept={detailResource.data.allowed_extensions.map((extension) => `.${extension}`).join(",")} onChange={(event) => setFiles(Array.from(event.target.files ?? []))} className="mt-1 block w-full text-sm text-slate-600" /></label>}
                    {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
                    {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
                    <button disabled={busy} className="rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Submitting..." : latestSubmission ? "Update submission" : "Submit assignment"}</button>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
