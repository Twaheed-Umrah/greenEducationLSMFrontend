"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Download, FileUp, Save, Trash2 } from "lucide-react";
import { downloadFile, listResults, request, resolveMediaUrl, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Criterion = { id: number; title: string; description: string; max_points: string; position: number };
type Attachment = { id: number; original_name: string; url: string };
type Assignment = {
  id: number;
  course: number;
  title: string;
  instructions: string;
  due_at: string | null;
  total_marks: string;
  pass_marks: string | null;
  late_policy: string;
  late_penalty_percent: number;
  allowed_extensions: string[];
  max_file_mb: number;
  allow_text: boolean;
  allow_link: boolean;
  allow_files: boolean;
  allow_resubmission: boolean;
  max_resubmissions: number;
  plagiarism_enabled: boolean;
  show_plagiarism_to_student: boolean;
  is_published: boolean;
  attachments: Attachment[];
  rubric: Criterion[];
  submission_count: number;
  updated_at: string;
};
type Submission = {
  id: number;
  assignment: number;
  attempt_no: number;
  status: string;
  text: string;
  link_url: string;
  link_provider: string;
  is_late: boolean;
  submitted_at: string;
  marks: string | null;
  raw_marks: string | null;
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
type Comment = { id: number; author: number; author_name: string; text: string; anchor: string; created_at: string };
type Extension = { id: number; user: number; new_due_at: string; reason: string; granted_by: number | null };
type Learner = { id: number; user: { id: number; name: string; email: string } };
type PlagiarismStatus = { submission: number; enabled: boolean; status: string; score: string | null; adapter_available?: boolean; provider?: string; [key: string]: unknown };
type BulkResult = { graded: number; failed: number; results: { submission: number; ok: boolean; error?: string; message?: string }[] };

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TeacherAssignmentWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const assignmentId = /^\d+$/.test(id) ? Number(id) : null;
  const assignmentResource = useApiResource<Assignment>(assignmentId ? `/teacher/assignments/${assignmentId}/` : null);
  const assignment = assignmentResource.data;
  const rubricResource = useApiResource<Criterion[]>(assignmentId ? `/teacher/assignments/${assignmentId}/rubric/` : null);
  const rubricCriteria = rubricResource.data ?? assignment?.rubric ?? [];
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [late, setLate] = useState("");
  const [latest, setLatest] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rubricDraft, setRubricDraft] = useState<Pick<Criterion, "title" | "description" | "max_points">[] | null>(null);
  const [extensions, setExtensions] = useState<Extension[]>([]);
  const [extensionLoaded, setExtensionLoaded] = useState(false);
  const [extensionUser, setExtensionUser] = useState("");
  const [extensionDate, setExtensionDate] = useState("");
  const [extensionReason, setExtensionReason] = useState("");
  const [bulkSelected, setBulkSelected] = useState<Record<number, boolean>>({});
  const [bulkMarks, setBulkMarks] = useState<Record<number, string>>({});
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradeMarks, setGradeMarks] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");
  const [gradeOverride, setGradeOverride] = useState(false);
  const [gradeReason, setGradeReason] = useState("");
  const [rubricPoints, setRubricPoints] = useState<Record<number, { points: string; comment: string }>>({});
  const [commentText, setCommentText] = useState("");
  const [commentAnchor, setCommentAnchor] = useState("");
  const [resubmissionNote, setResubmissionNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null);

  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  if (late) params.set("late", late);
  if (latest) params.set("latest", "true");
  if (search.trim()) params.set("q", search.trim());
  const submissionsResource = useApiResource<Page<Submission> | Submission[]>(assignmentId ? `/teacher/assignments/${assignmentId}/submissions/?${params.toString()}` : null);
  const submissions = listResults(submissionsResource.data ?? []);
  const pageData = submissionsResource.data && !Array.isArray(submissionsResource.data) ? submissionsResource.data : null;
  const studentsResource = useApiResource<Page<Learner> | Learner[]>(assignment?.course ? `/teacher/courses/${assignment.course}/students/` : null);
  const learners = listResults(studentsResource.data ?? []);
  const detailResource = useApiResource<Submission>(selectedId ? `/teacher/submissions/${selectedId}/` : null);
  const commentsResource = useApiResource<Comment[]>(selectedId ? `/teacher/submissions/${selectedId}/comments/` : null);
  const plagiarismResource = useApiResource<PlagiarismStatus>(selectedId ? `/teacher/submissions/${selectedId}/plagiarism/` : null);

  function chooseSubmission(submission: Submission) {
    setSelectedId(submission.id);
    setSelectedSubmission(submission);
    setGradeMarks(submission.marks ?? "");
    setGradeFeedback(submission.feedback ?? "");
    setGradeOverride(false);
    setGradeReason("");
    setRubricPoints(Object.fromEntries(submission.rubric_scores.map((score) => [score.criterion, { points: score.points, comment: score.comment }])));
    setCommentText("");
    setCommentAnchor("");
    setResubmissionNote("");
    setError("");
    setNotice("");
  }

  async function saveAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignmentId) return;
    const form = new FormData(event.currentTarget);
    const due = String(form.get("due_at") ?? "");
    const passMarks = String(form.get("pass_marks") ?? "").trim();
    const body = {
      title: String(form.get("title") ?? "").trim(),
      instructions: String(form.get("instructions") ?? ""),
      due_at: due ? new Date(due).toISOString() : null,
      total_marks: String(form.get("total_marks") ?? ""),
      pass_marks: passMarks ? passMarks : null,
      late_policy: String(form.get("late_policy") ?? "penalty"),
      late_penalty_percent: Number(form.get("late_penalty_percent")),
      allowed_extensions: String(form.get("allowed_extensions") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
      max_file_mb: Number(form.get("max_file_mb")),
      allow_text: form.get("allow_text") === "on",
      allow_link: form.get("allow_link") === "on",
      allow_files: form.get("allow_files") === "on",
      allow_resubmission: form.get("allow_resubmission") === "on",
      max_resubmissions: Number(form.get("max_resubmissions")),
      plagiarism_enabled: form.get("plagiarism_enabled") === "on",
      show_plagiarism_to_student: form.get("show_plagiarism_to_student") === "on",
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Assignment>(`/teacher/assignments/${assignmentId}/`, { method: "PATCH", body });
      setNotice("Assignment settings saved.");
      await assignmentResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update assignment settings.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadAttachment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignmentId) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (!(form.get("file") instanceof File)) return setError("Choose an attachment first.");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Attachment>(`/teacher/assignments/${assignmentId}/attachments/`, { method: "POST", body: form });
      formElement.reset();
      setNotice("Assignment attachment uploaded.");
      await assignmentResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to upload attachment.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAttachment(attachment: Attachment) {
    if (!assignmentId || !window.confirm(`Remove "${attachment.original_name}"?`)) return;
    setBusyAction(`attachment-${attachment.id}`);
    setError("");
    try {
      await request<void>(`/teacher/assignments/${assignmentId}/attachments/${attachment.id}/`, { method: "DELETE" });
      setNotice("Attachment removed.");
      await assignmentResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove attachment.");
    } finally {
      setBusyAction("");
    }
  }

  async function saveRubric() {
    if (!assignmentId || !rubricDraft) return;
    setBusy(true);
    setError("");
    try {
      const saved = await request<Criterion[]>(`/teacher/assignments/${assignmentId}/rubric/`, { method: "PUT", body: { criteria: rubricDraft } });
      rubricResource.setData(saved);
      setRubricDraft(null);
      setNotice("Rubric saved.");
      await Promise.all([assignmentResource.reload(), rubricResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the rubric.");
    } finally {
      setBusy(false);
    }
  }

  async function loadExtensions() {
    if (!assignmentId) return;
    setBusyAction("extensions");
    setError("");
    try {
      const result = await request<Extension[]>(`/teacher/assignments/${assignmentId}/extensions/`);
      setExtensions(result);
      setExtensionLoaded(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load extensions.");
    } finally {
      setBusyAction("");
    }
  }

  async function grantExtension(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignmentId || !extensionUser || !extensionDate) return setError("Select an enrolled learner and a future deadline.");
    setBusyAction("grant-extension");
    setError("");
    try {
      await request<Extension>(`/teacher/assignments/${assignmentId}/extensions/`, {
        method: "POST",
        body: { user: Number(extensionUser), new_due_at: new Date(extensionDate).toISOString(), reason: extensionReason.trim() },
      });
      setNotice("Deadline extension granted.");
      setExtensionReason("");
      await loadExtensions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to grant extension.");
    } finally {
      setBusyAction("");
    }
  }

  async function assignmentAction(action: "publish" | "unpublish" | "delete") {
    if (!assignmentId) return;
    if (action === "delete" && !window.confirm("Delete this assignment? Assignments with submissions cannot be deleted.")) return;
    setBusyAction(action);
    setError("");
    try {
      if (action === "delete") {
        await request<void>(`/teacher/assignments/${assignmentId}/`, { method: "DELETE" });
        router.push("/teacher/assignments");
      } else {
        await request<Assignment>(`/teacher/assignments/${assignmentId}/actions/${action}/`, { method: "POST", body: {} });
        setNotice(`Assignment ${action}ed.`);
        await assignmentResource.reload();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to ${action} assignment.`);
    } finally {
      setBusyAction("");
    }
  }

  async function bulkGrade() {
    if (!assignmentId) return;
    const grades = Object.entries(bulkSelected).flatMap(([submission, selected]) => selected
      ? [{ submission: Number(submission), marks: bulkMarks[Number(submission)] ?? "" }]
      : []);
    if (!grades.length || grades.some((grade) => !grade.marks.trim())) {
      setError("Select submissions and enter marks for each selected row.");
      return;
    }
    if (grades.length > 200) {
      setError("Bulk grading is limited to 200 submissions per request.");
      return;
    }
    if (!window.confirm(`Bulk grade ${grades.length} submission(s)? Existing grades cannot be overridden in bulk.`)) return;
    setBusyAction("bulk-grade");
    setError("");
    setBulkResult(null);
    try {
      const result = await request<BulkResult>(`/teacher/assignments/${assignmentId}/bulk-grade/`, { method: "POST", body: { grades } });
      setBulkResult(result);
      setBulkSelected({});
      setNotice(`Bulk grading complete: ${result.graded} graded, ${result.failed} failed.`);
      await submissionsResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to bulk grade submissions.");
    } finally {
      setBusyAction("");
    }
  }

  async function gradeSubmission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSubmission) return;
    if (!gradeMarks.trim() && !rubricCriteria.some((criterion) => rubricPoints[criterion.id]?.points.trim())) {
      setError("Provide marks or at least one rubric score.");
      return;
    }
    if (gradeOverride && !gradeReason.trim()) return setError("A reason is required for a grade override.");
    if (gradeOverride && !window.confirm("Save this grade override? It is audited and cannot be undone.")) return;
    const rubric = rubricCriteria.flatMap((criterion) => {
      const score = rubricPoints[criterion.id];
      return score?.points.trim() ? [{ criterion: criterion.id, points: score.points, comment: score.comment }] : [];
    }) ?? [];
    setBusyAction("grade-submission");
    setError("");
    try {
      const updated = await request<Submission>(`/teacher/submissions/${selectedSubmission.id}/grade/`, {
        method: "POST",
        body: {
          ...(gradeMarks.trim() ? { marks: gradeMarks } : {}),
          ...(rubric.length ? { rubric } : {}),
          feedback: gradeFeedback,
          expected_version: detailResource.data?.version ?? selectedSubmission.version,
          override: gradeOverride,
          reason: gradeReason.trim(),
        },
      });
      setSelectedSubmission(updated);
      setNotice("Submission grade saved.");
      await Promise.all([detailResource.reload(), submissionsResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to grade this submission.");
    } finally {
      setBusyAction("");
    }
  }

  async function requestResubmission() {
    if (!selectedSubmission) return;
    setBusyAction("resubmission");
    setError("");
    try {
      const updated = await request<Submission>(`/teacher/submissions/${selectedSubmission.id}/resubmission/`, { method: "POST", body: { note: resubmissionNote } });
      setSelectedSubmission(updated);
      setNotice("Resubmission requested.");
      await Promise.all([detailResource.reload(), submissionsResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request resubmission.");
    } finally {
      setBusyAction("");
    }
  }

  async function postComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSubmission || !commentText.trim()) return;
    setBusyAction("comment");
    setError("");
    try {
      await request<Comment>(`/teacher/submissions/${selectedSubmission.id}/comments/`, {
        method: "POST",
        body: { text: commentText.trim(), anchor: commentAnchor.trim() },
      });
      setCommentText("");
      setCommentAnchor("");
      await commentsResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to post comment.");
    } finally {
      setBusyAction("");
    }
  }

  async function checkPlagiarism() {
    if (!selectedSubmission) return;
    setBusyAction("plagiarism");
    setError("");
    try {
      await request<PlagiarismStatus>(`/teacher/submissions/${selectedSubmission.id}/plagiarism/`, { method: "POST", body: {} });
      await Promise.all([plagiarismResource.reload(), submissionsResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request plagiarism check.");
    } finally {
      setBusyAction("");
    }
  }

  async function downloadAssignmentFile(kind: "zip" | "grades", format: "csv" | "xlsx" = "csv") {
    if (!assignmentId) return;
    setBusyAction(kind);
    setError("");
    try {
      const path = kind === "zip" ? `/teacher/assignments/${assignmentId}/download-zip/?latest=${latest}` : `/teacher/assignments/${assignmentId}/grades-export/?fmt=${format}`;
      await downloadFile(path, kind === "zip" ? `assignment-${assignmentId}-submissions.zip` : `assignment-${assignmentId}-grades.${format}`);
      setNotice(kind === "zip" ? "Submission ZIP downloaded." : "Grade export downloaded.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to download ${kind}.`);
    } finally {
      setBusyAction("");
    }
  }

  if (!assignmentId) return <p role="alert" className="text-sm text-rose-700">Invalid assignment ID.</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><Link href="/teacher/assignments" className="text-sm font-medium text-blue-700 hover:underline">← Back to assignments</Link><p className="mt-4 text-sm font-semibold uppercase tracking-wide text-blue-700">Assignment workspace</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">{assignment?.title ?? "Loading assignment…"}</h1></div><div className="flex flex-wrap gap-2"><button type="button" disabled={Boolean(busyAction)} onClick={() => void assignmentAction(assignment?.is_published ? "unpublish" : "publish")} className="border border-blue-700 px-3 py-2 text-sm font-semibold text-blue-800 disabled:opacity-50">{assignment?.is_published ? "Unpublish" : "Publish"}</button><button type="button" disabled={Boolean(busyAction)} onClick={() => void assignmentAction("delete")} className="border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">Delete</button></div></header>
      <RequestNotice loading={assignmentResource.loading} error={assignmentResource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {assignment && <>
        <form key={assignment.updated_at} onSubmit={saveAssignment} className="space-y-4 border border-slate-200 bg-white p-5"><div><h2 className="font-heading text-lg font-bold text-slate-900">Assignment settings</h2><p className="mt-1 text-xs text-slate-500">Course #{assignment.course} · {assignment.submission_count} submissions</p></div>
          <div className="grid gap-3 md:grid-cols-2"><label className="text-xs font-medium text-slate-700">Title<input name="title" required maxLength={200} defaultValue={assignment.title} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Due date<input name="due_at" type="datetime-local" defaultValue={localDateValue(assignment.due_at)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <label className="block text-xs font-medium text-slate-700">Instructions<textarea name="instructions" defaultValue={assignment.instructions} rows={4} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="text-xs font-medium text-slate-700">Total marks<input name="total_marks" type="number" min="0.01" step="0.01" required defaultValue={assignment.total_marks} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Passing marks<input name="pass_marks" type="number" min="0" step="0.01" defaultValue={assignment.pass_marks ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Late policy<select name="late_policy" defaultValue={assignment.late_policy} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["allow", "penalty", "deny"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Late penalty %<input name="late_penalty_percent" type="number" min="0" max="100" defaultValue={assignment.late_penalty_percent} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Allowed file extensions, comma separated<input name="allowed_extensions" defaultValue={assignment.allowed_extensions.join(", ")} placeholder=".pdf, .docx" className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium text-slate-700">Max file MB<input name="max_file_mb" type="number" min="1" max="1024" defaultValue={assignment.max_file_mb} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Max resubmissions<input name="max_resubmissions" type="number" min="0" max="20" defaultValue={assignment.max_resubmissions} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div></div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">{[["allow_text", "Text"], ["allow_link", "Links"], ["allow_files", "Files"], ["allow_resubmission", "Resubmissions"], ["plagiarism_enabled", "Plagiarism checking"], ["show_plagiarism_to_student", "Show plagiarism status to learners"]].map(([name, label]) => <label key={name} className="flex items-center gap-2"><input name={name} type="checkbox" defaultChecked={Boolean(assignment[name as keyof Assignment])} />{label}</label>)}</div>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" />Save settings</button>
        </form>

        <section className="space-y-3 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold text-slate-900">Assignment attachments</h2><form onSubmit={uploadAttachment} className="flex flex-wrap items-end gap-3"><label className="flex-1 text-xs font-medium text-slate-700">Upload assignment brief or resource<input type="file" name="file" required className="mt-1 block w-full text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2" /></label><button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"><FileUp className="h-4 w-4" />Upload</button></form><ul className="divide-y divide-slate-100">{assignment.attachments.map((file) => <li key={file.id} className="flex items-center justify-between gap-3 py-2 text-sm"><a href={resolveMediaUrl(file.url) ?? "#"} target="_blank" rel="noreferrer" className="text-blue-700 underline">{file.original_name}</a><button type="button" disabled={busyAction === `attachment-${file.id}`} onClick={() => void deleteAttachment(file)} aria-label={`Remove ${file.original_name}`} className="p-2 text-rose-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></li>)}</ul>{assignment.attachments.length === 0 && <p className="text-sm text-slate-500">No attachments uploaded.</p>}</section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Rubric</h2><p className="text-xs text-slate-500">Saving replaces all criteria. Rubric maximum points should align with total marks.</p></div>{rubricDraft === null ? <button type="button" onClick={() => setRubricDraft(rubricCriteria.map(({ title, description, max_points }) => ({ title, description, max_points })))} className="border border-slate-300 px-3 py-2 text-sm font-semibold">Edit rubric</button> : <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void saveRubric()} className="bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Save rubric</button><button type="button" onClick={() => setRubricDraft(null)} className="border border-slate-300 px-3 py-2 text-sm">Cancel</button></div>}</div><RequestNotice loading={rubricResource.loading} error={rubricResource.error} />{(rubricDraft ?? rubricCriteria).map((criterion, index) => <div key={index} className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_2fr_150px_auto]"><input disabled={rubricDraft === null} value={criterion.title} onChange={(event) => setRubricDraft((current) => current?.map((row, i) => i === index ? { ...row, title: event.target.value } : row) ?? null)} placeholder="Criterion title" className="h-9 border border-slate-200 px-3 text-sm" /><input disabled={rubricDraft === null} value={criterion.description} onChange={(event) => setRubricDraft((current) => current?.map((row, i) => i === index ? { ...row, description: event.target.value } : row) ?? null)} placeholder="Description" className="h-9 border border-slate-200 px-3 text-sm" /><input disabled={rubricDraft === null} type="number" min="0.01" step="0.01" value={criterion.max_points} onChange={(event) => setRubricDraft((current) => current?.map((row, i) => i === index ? { ...row, max_points: event.target.value } : row) ?? null)} className="h-9 border border-slate-200 px-3 text-sm" />{rubricDraft && <button type="button" onClick={() => setRubricDraft((current) => current?.filter((_, i) => i !== index) ?? null)} aria-label="Remove rubric criterion" className="p-2 text-rose-700"><Trash2 className="h-4 w-4" /></button>}</div>)}{rubricDraft && <button type="button" onClick={() => setRubricDraft((current) => [...(current ?? []), { title: "", description: "", max_points: "1" }])} className="text-sm font-semibold text-blue-700">+ Add criterion</button>}</section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Deadline extensions</h2><p className="text-xs text-slate-500">Grant to a learner enrolled in this course.</p></div><button type="button" disabled={busyAction === "extensions"} onClick={() => void loadExtensions()} className="border border-slate-300 px-3 py-2 text-sm">{extensionLoaded ? "Refresh" : "Load extensions"}</button></div><form onSubmit={grantExtension} className="grid gap-3 md:grid-cols-4"><label className="text-xs font-medium text-slate-700">Learner<select required value={extensionUser} onChange={(event) => setExtensionUser(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Select enrolled learner</option>{learners.map((learner) => <option key={learner.user.id} value={learner.user.id}>{learner.user.name} · {learner.user.email}</option>)}</select></label><label className="text-xs font-medium text-slate-700">New due date<input required type="datetime-local" value={extensionDate} onChange={(event) => setExtensionDate(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Reason<input maxLength={300} value={extensionReason} onChange={(event) => setExtensionReason(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button disabled={busyAction === "grant-extension"} className="self-end bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Grant extension</button></form><RequestNotice loading={studentsResource.loading} error={studentsResource.error} />{extensionLoaded && <ul className="divide-y divide-slate-100">{extensions.map((extension) => <li key={extension.id} className="py-2 text-sm text-slate-700">Learner #{extension.user} · due {new Date(extension.new_due_at).toLocaleString()}{extension.reason ? ` · ${extension.reason}` : ""}</li>)}{extensions.length === 0 && <li className="py-2 text-sm text-slate-500">No extensions granted.</li>}</ul>}</section>

        <section className="space-y-4 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Submissions ({pageData?.count ?? submissions.length})</h2><p className="text-xs text-slate-500">Review, grade, request resubmission, comment, and check plagiarism.</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={Boolean(busyAction)} onClick={() => void downloadAssignmentFile("zip")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" />Download ZIP</button><button type="button" disabled={Boolean(busyAction)} onClick={() => void downloadAssignmentFile("grades", "csv")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" />CSV grades</button><button type="button" disabled={Boolean(busyAction)} onClick={() => void downloadAssignmentFile("grades", "xlsx")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" />XLSX grades</button></div></div>
          <div className="grid gap-2 md:grid-cols-4"><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); setBulkSelected({}); }} placeholder="Learner name or email" className="h-9 border border-slate-200 px-3 text-sm" /><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); setBulkSelected({}); }} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="">All statuses</option>{["submitted", "late", "graded", "resubmit_requested"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><select value={late} onChange={(event) => { setLate(event.target.value); setPage(1); setBulkSelected({}); }} className="h-9 border border-slate-200 bg-white px-2 text-sm"><option value="">Late: all</option><option value="true">Late</option><option value="false">On time</option></select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={latest} onChange={(event) => { setLatest(event.target.checked); setPage(1); setBulkSelected({}); }} />Newest attempt per learner</label></div>
          <RequestNotice loading={submissionsResource.loading} error={submissionsResource.error} />
          <div className="divide-y divide-slate-100">{submissions.map((submission) => { const bulkIneligible = submission.status === "graded" || submission.status === "resubmit_requested"; return <article key={submission.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><label className="flex min-w-0 flex-1 items-start gap-2"><input type="checkbox" checked={Boolean(bulkSelected[submission.id])} disabled={bulkIneligible} onChange={(event) => setBulkSelected((current) => ({ ...current, [submission.id]: event.target.checked }))} className="mt-1" /><span><strong className="block text-sm text-slate-900">{submission.user_name} · {submission.user_email}</strong><span className="text-xs capitalize text-slate-500">Attempt #{submission.attempt_no} · {submission.status.replaceAll("_", " ")}{submission.is_late ? " · late" : ""} · {submission.marks ?? "not graded"}/{submission.total_marks}</span></span></label><input type="number" min="0" max={submission.total_marks} step="0.01" value={bulkMarks[submission.id] ?? ""} disabled={bulkIneligible} onChange={(event) => setBulkMarks((current) => ({ ...current, [submission.id]: event.target.value }))} placeholder="Bulk marks" className="h-9 w-28 border border-slate-200 px-2 text-sm disabled:bg-slate-50" /><button type="button" onClick={() => chooseSubmission(submission)} className="border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-800">Review / grade</button></article>; })}</div>
          <button type="button" disabled={busyAction === "bulk-grade"} onClick={() => void bulkGrade()} className="bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyAction === "bulk-grade" ? "Processing…" : `Bulk grade selected (${Object.values(bulkSelected).filter(Boolean).length})`}</button>
          {bulkResult && <div className="border border-slate-200 bg-slate-50 p-3 text-sm"><p>{bulkResult.graded} succeeded · {bulkResult.failed} failed</p>{bulkResult.results.filter((item) => !item.ok).map((item) => <p key={item.submission} className="text-xs text-rose-700">Submission #{item.submission}: {item.message ?? item.error}</p>)}</div>}
          {!submissionsResource.loading && !submissionsResource.error && submissions.length === 0 && <p className="text-sm text-slate-500">No submissions match these filters.</p>}
          {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between border-t border-slate-100 pt-3"><button type="button" disabled={!pageData.previous || submissionsResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || submissionsResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-3 py-2 text-xs disabled:opacity-40">Next</button></div>}
        </section>

        {selectedSubmission && <section className="space-y-4 border border-blue-200 bg-white p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">Submission #{selectedSubmission.id}</h2><p className="text-sm text-slate-600">{selectedSubmission.user_name} · {selectedSubmission.user_email} · Attempt #{selectedSubmission.attempt_no}</p></div><button type="button" onClick={() => { setSelectedSubmission(null); setSelectedId(null); }} className="border border-slate-200 px-3 py-1.5 text-xs">Close</button></div><RequestNotice loading={detailResource.loading} error={detailResource.error} />
          {selectedSubmission.text && <div className="whitespace-pre-wrap border border-slate-100 bg-slate-50 p-3 text-sm">{selectedSubmission.text}</div>}{selectedSubmission.link_url && <a href={selectedSubmission.link_url} target="_blank" rel="noreferrer" className="block break-all text-sm text-blue-700 underline">{selectedSubmission.link_provider || "External link"} · {selectedSubmission.link_url}</a>}{selectedSubmission.files.map((file) => <a key={file.id} href={resolveMediaUrl(file.url) ?? "#"} target="_blank" rel="noreferrer" className="mr-3 text-sm text-blue-700 underline">{file.name}</a>)}
          {selectedSubmission.status === "resubmit_requested" && <p className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">A resubmission has been requested; this version cannot be graded. Review the learner’s next attempt when it arrives.</p>}<form onSubmit={gradeSubmission} className="space-y-3 border-t border-slate-100 pt-4"><h3 className="font-semibold text-slate-900">Grade submission</h3><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Marks (max {selectedSubmission.total_marks})<input type="number" min="0" max={selectedSubmission.total_marks} step="0.01" value={gradeMarks} onChange={(event) => setGradeMarks(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Feedback<input maxLength={5000} value={gradeFeedback} onChange={(event) => setGradeFeedback(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>{rubricCriteria.map((criterion) => <div key={criterion.id} className="grid gap-2 sm:grid-cols-[1fr_120px_1fr]"><p className="text-sm text-slate-700">{criterion.title} · max {criterion.max_points}</p><input type="number" min="0" max={criterion.max_points} step="0.01" aria-label={`${criterion.title} points`} value={rubricPoints[criterion.id]?.points ?? ""} onChange={(event) => setRubricPoints((current) => ({ ...current, [criterion.id]: { points: event.target.value, comment: current[criterion.id]?.comment ?? "" } }))} placeholder="Points" className="h-9 border border-slate-200 px-2 text-sm" /><input aria-label={`${criterion.title} comment`} value={rubricPoints[criterion.id]?.comment ?? ""} onChange={(event) => setRubricPoints((current) => ({ ...current, [criterion.id]: { points: current[criterion.id]?.points ?? "", comment: event.target.value } }))} placeholder="Criterion feedback" className="h-9 border border-slate-200 px-2 text-sm" /></div>)}<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gradeOverride} onChange={(event) => setGradeOverride(event.target.checked)} />Override an existing grade (requires reason)</label>{gradeOverride && <label className="block text-xs font-medium text-slate-700">Override reason<input maxLength={300} value={gradeReason} onChange={(event) => setGradeReason(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>}<button type="submit" disabled={busyAction === "grade-submission" || selectedSubmission.status === "resubmit_requested"} className="bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Save grade</button></form>
          <div className="grid gap-4 border-t border-slate-100 pt-4 lg:grid-cols-2"><div className="space-y-3"><h3 className="font-semibold">Comments</h3><RequestNotice loading={commentsResource.loading} error={commentsResource.error} /><ul className="space-y-2">{(commentsResource.data ?? []).map((comment) => <li key={comment.id} className="border border-slate-100 p-3 text-sm"><strong>{comment.author_name}</strong>{comment.anchor && <span className="text-xs text-slate-500"> · {comment.anchor}</span>}<p className="mt-1 whitespace-pre-wrap">{comment.text}</p><time className="text-xs text-slate-500">{new Date(comment.created_at).toLocaleString()}</time></li>)}</ul><form onSubmit={postComment} className="space-y-2"><input value={commentAnchor} onChange={(event) => setCommentAnchor(event.target.value)} maxLength={200} placeholder="Anchor / page reference (optional)" className="h-9 w-full border border-slate-200 px-3 text-xs" /><textarea required maxLength={3000} value={commentText} onChange={(event) => setCommentText(event.target.value)} rows={3} placeholder="Add feedback comment" className="w-full border border-slate-200 p-3 text-sm" /><button disabled={busyAction === "comment"} className="border border-slate-300 px-3 py-2 text-sm">Post comment</button></form></div>
            <div className="space-y-4"><div className="space-y-2"><h3 className="font-semibold">Resubmission</h3><textarea maxLength={2000} value={resubmissionNote} onChange={(event) => setResubmissionNote(event.target.value)} rows={2} placeholder="Instructions for the learner" className="w-full border border-slate-200 p-3 text-sm" /><button type="button" disabled={busyAction === "resubmission" || selectedSubmission.status === "resubmit_requested"} onClick={() => void requestResubmission()} className="border border-amber-300 px-3 py-2 text-sm text-amber-900 disabled:opacity-50">Request resubmission</button></div><div className="space-y-2 border-t border-slate-100 pt-3"><h3 className="font-semibold">Plagiarism status</h3><RequestNotice loading={plagiarismResource.loading} error={plagiarismResource.error} />{plagiarismResource.data && <p className="text-sm text-slate-600">Enabled: {plagiarismResource.data.enabled ? "yes" : "no"} · Status: {plagiarismResource.data.status} · Score: {plagiarismResource.data.score ?? "—"}{plagiarismResource.data.provider ? ` · Provider: ${plagiarismResource.data.provider}` : ""}</p>}<button type="button" disabled={busyAction === "plagiarism" || plagiarismResource.data?.enabled === false} onClick={() => void checkPlagiarism()} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-50">Request plagiarism check</button><p className="text-xs text-slate-500">The backend reports unsupported or unconfigured providers explicitly; it does not invent a score.</p></div></div>
          </div>
        </section>}
      </>}
    </div>
  );
}
