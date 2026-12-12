"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Trash2, Users } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CourseStaff = {
  id: number;
  user_email: string;
  user_name: string;
  role: "assistant" | "co_instructor";
  can_edit_content: boolean;
  can_grade: boolean;
};

export default function CourseStaffPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const validId = Number.isSafeInteger(courseId) && courseId > 0;
  const resource = useApiResource<Page<CourseStaff> | CourseStaff[]>(validId ? `/teacher/courses/${courseId}/staff/` : null);
  const staff = listResults(resource.data ?? []);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<CourseStaff["role"]>("assistant");
  const [canEditContent, setCanEditContent] = useState(false);
  const [canGrade, setCanGrade] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function addStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<CourseStaff>(`/teacher/courses/${courseId}/staff/`, {
        method: "POST",
        body: { email: email.trim(), role, can_edit_content: canEditContent, can_grade: canGrade },
      });
      setEmail("");
      setNotice("Course staff member added or updated.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to add this teacher.");
    } finally {
      setBusy(false);
    }
  }

  async function removeStaff(member: CourseStaff) {
    if (!window.confirm(`Remove ${member.user_name} from this course?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/courses/${courseId}/staff/${member.id}/`, { method: "DELETE" });
      setNotice(`${member.user_name} was removed from the course.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove this course staff member.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Course authoring</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course staff</h1><p className="mt-1 text-slate-600">Delegate course work for course {validId ? `#${courseId}` : ""}. Only the course owner can manage staff.</p></header>
      {!validId && <p role="alert" className="text-sm text-rose-700">Invalid course identifier.</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={addStaff} className="space-y-4 border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-slate-900">Add a teacher</h2>
        <label className="block text-sm font-medium text-slate-700">Approved teacher email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 md:max-w-xl" /></label>
        <label className="block text-sm font-medium text-slate-700">Role<select value={role} onChange={(event) => setRole(event.target.value as CourseStaff["role"])} className="mt-1 block h-10 w-full border border-slate-200 bg-white px-3 md:max-w-xl"><option value="assistant">Teaching assistant</option><option value="co_instructor">Co-instructor</option></select></label>
        <div className="flex flex-wrap gap-5 text-sm text-slate-700"><label className="inline-flex items-center gap-2"><input type="checkbox" checked={canEditContent} onChange={(event) => setCanEditContent(event.target.checked)} />Can edit course content</label><label className="inline-flex items-center gap-2"><input type="checkbox" checked={canGrade} onChange={(event) => setCanGrade(event.target.checked)} />Can grade</label></div>
        <button type="submit" disabled={!validId || busy} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Add teacher"}</button>
      </form>
      <section className="space-y-3">{staff.map((member) => <article key={member.id} className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><Users className="h-5 w-5 text-emerald-700" /><div><p className="font-semibold text-slate-900">{member.user_name}</p><p className="text-sm text-slate-500">{member.user_email}</p><p className="mt-1 text-xs capitalize text-slate-600">{member.role.replace("_", " ")} · {member.can_edit_content ? "can edit content" : "view access"} · {member.can_grade ? "can grade" : "cannot grade"}</p></div></div><button type="button" disabled={busy} onClick={() => void removeStaff(member)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Remove</button></article>)}</section>
      {!resource.loading && !resource.error && staff.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No course staff assigned.</p>}
    </div>
  );
}
