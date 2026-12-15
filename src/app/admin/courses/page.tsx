"use client";

import { useState } from "react";
import { Search, Check, X, Pencil, Plus, Copy, Archive, Trash2, Star, Flame, Video } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { CourseCurriculumModal } from "@/components/admin/CourseCurriculumModal";

type Course = {
  id: number;
  title: string;
  subtitle: string;
  status: string;
  price: string;
  enrolled_count: number;
  category: number | null;
  level: string;
  teacher_id: number;
  is_featured: boolean;
  is_trending: boolean;
};
type CourseDetail = Course & {
  description: string;
  language: string;
  discount_price: string | null;
  validity_days: number | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  requirements: string[];
  outcomes: string[];
  target_audience: string[];
  tags: number[];
  certificate_enabled: boolean;
  allow_messages: boolean;
  completion_min_progress: number;
  completion_min_quiz_percent: number | null;
  completion_require_assignments: boolean;
  completion_require_final_exam: boolean;
  enrollment_impact: { active_enrollments: number; completed_enrollments: number; total_enrollments: number; paid_order_items: number };
};
type Category = { id: number; name: string; is_active: boolean };
type Tag = { id: number; name: string };
type ApprovedTeacher = { id: number; name: string; email: string; status: string; approval_status: string };

const statusLabel = (status: string) => ({
  published: "Published",
  pending: "Pending Review",
  draft: "Draft",
  archived: "Archived",
  rejected: "Rejected",
  changes_requested: "Changes requested",
}[status] ?? status);

function listField(value: FormDataEntryValue | null) {
  return String(value ?? "").split("\n").map((item) => item.trim()).filter(Boolean);
}

function localDateValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function AdminCoursesPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [curriculumCourse, setCurriculumCourse] = useState<{ id: number; title: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const params = new URLSearchParams();
  if (query.trim()) params.set("search", query.trim());
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApiResource<Page<Course> | Course[]>(`/admin/courses/?${params.toString()}`);
  const detailResource = useApiResource<CourseDetail>(editingId ? `/admin/courses/${editingId}/` : null, true, Boolean(editingId));
  const categoryResource = useApiResource<Category[] | Page<Category>>("/admin/categories/?page_size=100", true, editorOpen);
  const tagResource = useApiResource<Tag[] | Page<Tag>>("/admin/tags/?page_size=100", true, editorOpen);
  const teacherResource = useApiResource<Page<ApprovedTeacher> | ApprovedTeacher[]>("/admin/teachers/?approval_status=approved&page_size=100", true, editorOpen && !editingId);
  const courses = listResults(data ?? []);
  const categories = listResults(categoryResource.data ?? []);
  const tags = listResults(tagResource.data ?? []);
  const availableTeachers = listResults(teacherResource.data ?? []).filter(
    (teacher) => teacher.approval_status === "approved" && teacher.status === "active",
  );
  const detail = detailResource.data?.id === editingId ? detailResource.data : null;

  function showEditor(courseId: number | null) {
    setActionError("");
    setNotice("");
    setEditingId(courseId);
    setEditorOpen(true);
  }

  async function review(course: Course, decision: "approve" | "reject" | "request_changes") {
    const comments = decision === "approve" ? "" : window.prompt(`Add feedback to ${decision === "reject" ? "reject" : "request changes for"} this course:`);
    if (comments === null) return;
    if (decision !== "approve" && !comments.trim()) {
      setActionError("Feedback is required to reject a course or request changes.");
      return;
    }
    setActionError("");
    setNotice("");
    setBusyId(course.id);
    try {
      await request(`/admin/courses/${course.id}/review/`, {
        method: "POST",
        body: { decision, comments: comments?.trim() ?? "" },
      });
      setNotice(`Course ${decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "returned for changes"}.`);
      await reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to review course.");
    } finally {
      setBusyId(null);
    }
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const optionError = categoryResource.error || tagResource.error || (!editingId ? teacherResource.error : "");
    const optionsLoading = categoryResource.loading || tagResource.loading || (!editingId && teacherResource.loading);
    if (optionsLoading || optionError) {
      setActionError(optionError || "Wait for the course options to finish loading before saving.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const rawTags = String(formData.get("tags") ?? "").trim();
    const tagIds = rawTags ? rawTags.split(",").map((value) => Number(value.trim())) : [];
    if (tagIds.some((id) => !Number.isInteger(id) || id < 1) || tagIds.length > 10) {
      setActionError("Tag IDs must be positive whole numbers, with at most 10 tags.");
      return;
    }
    const knownTagIds = new Set(tags.map((tag) => tag.id));
    if (tagIds.some((id) => !knownTagIds.has(id))) {
      setActionError("Choose tag IDs from the available tags listed below the field.");
      return;
    }
    const optionalNumber = (name: string) => {
      const value = String(formData.get(name) ?? "").trim();
      return value ? Number(value) : null;
    };
    const rawSaleStarts = String(formData.get("sale_starts_at") ?? "");
    const rawSaleEnds = String(formData.get("sale_ends_at") ?? "");
    const dateValue = (value: string) => {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date.toISOString();
    };
    const saleStartsAt = dateValue(rawSaleStarts);
    const saleEndsAt = dateValue(rawSaleEnds);
    const requirements = listField(formData.get("requirements"));
    const outcomes = listField(formData.get("outcomes"));
    const targetAudience = listField(formData.get("target_audience"));
    if (
      [requirements, outcomes, targetAudience].some(
        (items) => items.length > 20 || items.some((item) => item.length > 300),
      )
    ) {
      setActionError("Requirements, outcomes, and audience lists allow at most 20 entries of 300 characters each.");
      return;
    }
    if ((rawSaleStarts && !saleStartsAt) || (rawSaleEnds && !saleEndsAt)) {
      setActionError("Enter valid sale start and end dates.");
      return;
    }
    if (saleStartsAt && saleEndsAt && new Date(saleEndsAt) <= new Date(saleStartsAt)) {
      setActionError("The sale end must be later than the sale start.");
      return;
    }
    const priceValue = Number(formData.get("price"));
    const discountPrice = optionalNumber("discount_price");
    if (!Number.isFinite(priceValue) || priceValue < 0 || priceValue > 99999999.99) {
      setActionError("Regular price must be between 0 and 99,999,999.99.");
      return;
    }
    if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0 || discountPrice > priceValue)) {
      setActionError("Discount price must be non-negative and cannot exceed the regular price.");
      return;
    }
    const categoryId = optionalNumber("category");
    const keepInactiveCategory =
      editingId !== null &&
      detail !== null &&
      categoryId === detail.category &&
      categories.some((category) => category.id === categoryId && !category.is_active);
    const payload: Record<string, unknown> = {
      title: String(formData.get("title") ?? "").trim(),
      subtitle: String(formData.get("subtitle") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      category: keepInactiveCategory ? undefined : categoryId,
      tags: tagIds,
      level: String(formData.get("level") ?? ""),
      language: String(formData.get("language") ?? "").trim(),
      price: String(formData.get("price") ?? "0"),
      discount_price: discountPrice,
      sale_starts_at: saleStartsAt,
      sale_ends_at: saleEndsAt,
      validity_days: optionalNumber("validity_days"),
      requirements,
      outcomes,
      target_audience: targetAudience,
      certificate_enabled: formData.get("certificate_enabled") === "on",
      allow_messages: formData.get("allow_messages") === "on",
      completion_min_progress: Number(formData.get("completion_min_progress") || 1),
      completion_min_quiz_percent: Number(formData.get("completion_min_quiz_percent") || 0),
      completion_require_assignments: formData.get("completion_require_assignments") === "on",
      completion_require_final_exam: formData.get("completion_require_final_exam") === "on",
    };
    if (!editingId) payload.teacher = Number(formData.get("teacher"));
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      if (editingId) {
        await request(`/admin/courses/${editingId}/`, { method: "PATCH", body: payload });
        setNotice("Course details updated.");
      } else {
        await request("/admin/courses/create/", { method: "POST", body: payload });
        setNotice("Course created for the selected approved teacher.");
      }
      await reload();
      setEditorOpen(false);
      setEditingId(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to save course.");
    } finally {
      setBusy(false);
    }
  }

  async function courseAction(course: Course, action: "unpublish" | "archive" | "restore" | "duplicate") {
    const reason = action === "duplicate" || action === "restore"
      ? ""
      : window.prompt(`Optional reason to ${action} "${course.title}":`);
    if (reason === null) return;
    setBusyId(course.id);
    setActionError("");
    setNotice("");
    try {
      await request(`/admin/courses/${course.id}/actions/${action}/`, { method: "POST", body: { reason: reason.trim() } });
      setNotice(action === "duplicate" ? "Course duplicated as a draft." : `Course ${action === "unpublish" ? "unpublished" : action === "archive" ? "archived" : "restored to draft"}.`);
      await Promise.all([reload(), detailResource.reload()]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : `Unable to ${action} this course.`);
    } finally {
      setBusyId(null);
    }
  }

  async function updateFlags(course: Course, field: "is_featured" | "is_trending") {
    setBusyId(course.id);
    setActionError("");
    setNotice("");
    try {
      await request(`/admin/courses/${course.id}/flags/`, {
        method: "POST",
        body: { is_featured: field === "is_featured" ? !course.is_featured : course.is_featured, is_trending: field === "is_trending" ? !course.is_trending : course.is_trending },
      });
      setNotice(`${field === "is_featured" ? "Featured" : "Trending"} status updated.`);
      await reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to update course flags.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCourse() {
    if (!detail) return;
    const impact = detail.enrollment_impact;
    const message = `Delete "${detail.title}"? It has ${impact.total_enrollments} enrollments and ${impact.paid_order_items} paid order items. Courses with enrollments or any order history cannot be deleted; archive them instead.`;
    if (!window.confirm(message)) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await request(`/admin/courses/${detail.id}/`, { method: "DELETE" });
      setNotice("Course deleted.");
      setEditorOpen(false);
      setEditingId(null);
      await reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to delete course.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">Course Management</h1><p className="mt-1 text-slate-600">Review submissions, manage courses, and monitor platform content.</p></div>
        <button type="button" onClick={() => showEditor(null)} className="inline-flex items-center gap-2 bg-violet-700 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Create course</button>
      </div>
      {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search courses..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-violet-500" /></div><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All Status</option><option value="published">Published</option><option value="pending">Pending Review</option><option value="draft">Draft</option><option value="unpublished">Unpublished</option><option value="archived">Archived</option><option value="rejected">Rejected</option><option value="changes_requested">Changes requested</option></select></div>
      <RequestNotice loading={loading} error={error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Category</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Students</th><th className="px-5 py-3 font-medium">Price</th><th className="px-5 py-3 font-medium">Flags</th><th className="px-5 py-3 text-right font-medium">Actions</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{courses.map((course) => (<tr key={course.id} className="hover:bg-slate-50/50"><td className="px-5 py-4"><p className="font-medium text-slate-900">{course.title}</p><p className="text-xs text-slate-500">{course.subtitle}</p></td><td className="px-5 py-4 text-slate-600">{course.category ?? "—"}</td><td className="px-5 py-4"><span className="rounded-none bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{statusLabel(course.status)}</span></td><td className="px-5 py-4 text-slate-700">{course.enrolled_count}</td><td className="px-5 py-4 text-slate-700">₹{course.price}</td><td className="px-5 py-4"><div className="flex gap-1"><button type="button" disabled={busyId === course.id} aria-pressed={course.is_featured} aria-label={`${course.is_featured ? "Remove featured flag from" : "Feature"} ${course.title}`} onClick={() => void updateFlags(course, "is_featured")} className={`p-1 ${course.is_featured ? "text-amber-600" : "text-slate-400"}`}><Star className="h-4 w-4" /></button><button type="button" disabled={busyId === course.id} aria-pressed={course.is_trending} aria-label={`${course.is_trending ? "Remove trending flag from" : "Mark trending"} ${course.title}`} onClick={() => void updateFlags(course, "is_trending")} className={`p-1 ${course.is_trending ? "text-rose-600" : "text-slate-400"}`}><Flame className="h-4 w-4" /></button></div></td><td className="px-5 py-4 text-right"><div className="inline-flex items-center gap-1">{course.status === "pending" && <><button disabled={busyId === course.id} onClick={() => void review(course, "approve")} aria-label={`Approve ${course.title}`} className="rounded-none p-2 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"><Check className="h-4 w-4" /></button><button disabled={busyId === course.id} onClick={() => void review(course, "request_changes")} aria-label={`Request changes for ${course.title}`} className="rounded-none px-2 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50">Request changes</button><button disabled={busyId === course.id} onClick={() => void review(course, "reject")} aria-label={`Reject ${course.title}`} className="rounded-none p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><X className="h-4 w-4" /></button></>}<button type="button" onClick={() => setCurriculumCourse({ id: course.id, title: course.title })} className="inline-flex items-center gap-1 border border-violet-200 bg-violet-50 px-2 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-100"><Video className="h-3.5 w-3.5" />Curriculum &amp; Videos</button><button type="button" onClick={() => showEditor(course.id)} className="inline-flex items-center gap-1 border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700"><Pencil className="h-3.5 w-3.5" />Manage</button></div></td></tr>))}</tbody></table></div>
      {!loading && !error && !courses.length && <p className="p-5 text-sm text-slate-500">No courses match these filters.</p>}</div>

      {editorOpen && <div role="dialog" aria-modal="true" aria-label={editingId ? "Manage course" : "Create course"} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[92vh] w-full max-w-4xl overflow-y-auto bg-white p-5 shadow-xl"><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-heading text-xl font-bold text-slate-900">{editingId ? detail?.title ?? "Loading course..." : "Create course on behalf of a teacher"}</h2><p className="mt-1 text-sm text-slate-500">Course fields, visibility, enrollment impact, and lifecycle actions.</p></div><button type="button" onClick={() => { setEditorOpen(false); setEditingId(null); }} className="text-sm font-semibold text-slate-600">Close</button></div>
      {editingId && <RequestNotice loading={detailResource.loading} error={detailResource.error} />}
      <RequestNotice loading={categoryResource.loading || tagResource.loading || (!editingId && teacherResource.loading)} error={categoryResource.error || tagResource.error || (!editingId ? teacherResource.error : "")} />
      {detail && editingId && <div className="mb-4 grid gap-2 border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:grid-cols-4"><span>Active enrollments: {detail.enrollment_impact.active_enrollments}</span><span>Completed: {detail.enrollment_impact.completed_enrollments}</span><span>Total enrollments: {detail.enrollment_impact.total_enrollments}</span><span>Paid items: {detail.enrollment_impact.paid_order_items}</span></div>}
      {(!editingId || detail) && <form key={editingId ?? "new-course"} onSubmit={(event) => void saveCourse(event)} className="grid gap-3 sm:grid-cols-2">
        {!editingId && <label className="text-sm font-medium text-slate-700">Approved teacher<select name="teacher" required defaultValue="" className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">Select a teacher</option>{availableTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · {teacher.email}</option>)}</select>{teacherResource.error && <span className="mt-1 block text-xs text-rose-700" role="alert">{teacherResource.error}</span>}{!teacherResource.loading && !teacherResource.error && availableTeachers.length === 0 && <span className="mt-1 block text-xs text-amber-700">No active, approved teachers are available.</span>}</label>}
        <label className="text-sm font-medium text-slate-700">Title<input name="title" required minLength={3} maxLength={200} defaultValue={detail?.title ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Subtitle<input name="subtitle" maxLength={250} defaultValue={detail?.subtitle ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Category<select name="category" defaultValue={detail?.category ?? ""} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">No category</option>{categories.filter((category) => category.is_active || category.id === detail?.category).map((category) => <option key={category.id} value={category.id}>{category.name}{category.is_active ? "" : " (inactive; unchanged)"}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Level<select name="level" defaultValue={detail?.level ?? "beginner"} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3">{["beginner", "intermediate", "advanced", "all_levels"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Language<input name="language" required maxLength={30} defaultValue={detail?.language ?? "English"} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Regular price<input name="price" required type="number" min={0} max="99999999.99" step="0.01" defaultValue={detail?.price ?? "0"} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Discount price (optional)<input name="discount_price" type="number" min={0} max="99999999.99" step="0.01" defaultValue={detail?.discount_price ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Access validity days (optional)<input name="validity_days" type="number" min={1} max={36500} defaultValue={detail?.validity_days ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Tag IDs (comma-separated)<input name="tags" defaultValue={detail?.tags.join(", ") ?? ""} className="mt-1 h-10 w-full border border-slate-200 px-3" /><span className="text-xs text-slate-500">{tags.map((tag) => `${tag.id}: ${tag.name}`).join(" · ")}</span></label>
        <label className="text-sm font-medium text-slate-700">Sale starts<input name="sale_starts_at" type="datetime-local" defaultValue={localDateValue(detail?.sale_starts_at ?? null)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Sale ends<input name="sale_ends_at" type="datetime-local" defaultValue={localDateValue(detail?.sale_ends_at ?? null)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Description<textarea name="description" rows={4} defaultValue={detail?.description ?? ""} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <label className="text-sm font-medium text-slate-700">Requirements (one per line)<textarea name="requirements" rows={3} defaultValue={detail?.requirements.join("\n") ?? ""} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <label className="text-sm font-medium text-slate-700">Learning outcomes (one per line)<textarea name="outcomes" rows={3} defaultValue={detail?.outcomes.join("\n") ?? ""} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Target audience (one per line)<textarea name="target_audience" rows={2} defaultValue={detail?.target_audience.join("\n") ?? ""} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <label className="text-sm font-medium text-slate-700">Minimum completion progress %<input name="completion_min_progress" type="number" min={1} max={100} defaultValue={detail?.completion_min_progress ?? 100} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Minimum quiz score %<input name="completion_min_quiz_percent" type="number" min={0} max={100} defaultValue={detail?.completion_min_quiz_percent ?? 0} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <div className="flex flex-wrap gap-4 text-sm text-slate-700 sm:col-span-2"><label className="flex items-center gap-2"><input name="certificate_enabled" type="checkbox" defaultChecked={detail?.certificate_enabled ?? true} />Certificate enabled</label><label className="flex items-center gap-2"><input name="allow_messages" type="checkbox" defaultChecked={detail?.allow_messages ?? true} />Allow messages</label><label className="flex items-center gap-2"><input name="completion_require_assignments" type="checkbox" defaultChecked={detail?.completion_require_assignments ?? false} />Require assignments</label><label className="flex items-center gap-2"><input name="completion_require_final_exam" type="checkbox" defaultChecked={detail?.completion_require_final_exam ?? false} />Require final exam</label></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:col-span-2"><button type="submit" disabled={busy} className="bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : editingId ? "Save course" : "Create course"}</button>{editingId && detail && <div className="flex flex-wrap gap-2">{detail.status === "published" && <button type="button" disabled={busy || busyId === detail.id} onClick={() => void courseAction(detail, "unpublish")} className="border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">Unpublish</button>}{detail.status !== "archived" && <button type="button" disabled={busy || busyId === detail.id} onClick={() => void courseAction(detail, "archive")} className="inline-flex items-center gap-1 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"><Archive className="h-3.5 w-3.5" />Archive</button>}{detail.status === "archived" && <button type="button" disabled={busy || busyId === detail.id} onClick={() => void courseAction(detail, "restore")} className="border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">Restore to draft</button>}<button type="button" disabled={busy || busyId === detail.id} onClick={() => void courseAction(detail, "duplicate")} className="inline-flex items-center gap-1 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"><Copy className="h-3.5 w-3.5" />Duplicate</button><button type="button" disabled={busy} onClick={() => void deleteCourse()} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button></div>}</div>
      </form>}
      {editingId && detail && <p className="mt-3 text-xs text-slate-500">Featured/trending flags are changed from the course list. Review comments and status are controlled by review actions.</p>}
      </section></div>}
      {curriculumCourse && (
        <CourseCurriculumModal
          courseId={curriculumCourse.id}
          courseTitle={curriculumCourse.title}
          onClose={() => setCurriculumCourse(null)}
        />
      )}
    </div>
  );
}
