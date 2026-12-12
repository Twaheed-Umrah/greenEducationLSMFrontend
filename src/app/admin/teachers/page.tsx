"use client";

import { useState } from "react";
import { Search, Check, X, Eye } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Teacher = {
  id: number;
  name: string;
  email: string;
  status: string;
  approval_status: string;
  approval_note: string;
  commission_percent: string | null;
  courses: number;
  students: number;
  created_at: string;
};
type TeacherDetail = Teacher & {
  headline: string;
  bio: string;
  experience_years: number;
  qualifications: string;
  documents: { id: number; kind: string; original_name: string; status: string; review_note: string; url: string }[];
  course_summary: { total: number; published: number };
};

const stateStyle = (status: string) => status === "approved" ? "bg-emerald-50 text-emerald-700" : status === "pending" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";

export default function AdminTeachersPage() {
  const [query, setQuery] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [decision, setDecision] = useState<{ teacher: Teacher; type: "approve" | "reject" | "suspend" | "reactivate" } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (approvalStatus) params.set("approval_status", approvalStatus);
  const queryString = params.toString();
  const path = `/admin/teachers/${queryString ? `?${queryString}` : ""}`;
  const { data, loading, error, reload } = useApiResource<Page<Teacher> | Teacher[]>(path);
  const teachers = listResults(data ?? []);
  const detailResource = useApiResource<TeacherDetail>(selectedId ? `/admin/teachers/${selectedId}/` : "", true, Boolean(selectedId));
  const approvedCount = teachers.filter((teacher) => teacher.approval_status === "approved").length;
  const pendingCount = teachers.filter((teacher) => teacher.approval_status === "pending").length;

  async function submitDecision(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/teachers/${decision.teacher.id}/${decision.type}/`, {
        method: "POST",
        body: ["reject", "suspend"].includes(decision.type) ? { reason: note.trim() } : {},
      });
      const pastTense = { approve: "approved", reject: "rejected", suspend: "suspended", reactivate: "reactivated" }[decision.type];
      setActionMessage(`${decision.teacher.name} ${pastTense}.`);
      setDecision(null);
      setNote("");
      await reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : `Unable to ${decision.type} this teacher.`);
    } finally {
      setBusy(false);
    }
  }

  async function reviewDocument(documentId: number, decisionValue: "approve" | "reject") {
    const noteValue = decisionValue === "reject"
      ? window.prompt("Enter a reason for rejecting this document:")?.trim()
      : "";
    if (decisionValue === "reject" && !noteValue) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/teachers/documents/${documentId}/review/`, {
        method: "POST",
        body: { decision: decisionValue, note: noteValue ?? "" },
      });
      setActionMessage(`Document ${decisionValue === "approve" ? "approved" : "rejected"}.`);
      await detailResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to review this document.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCommission(event: React.FormEvent<HTMLFormElement>, teacherId: number) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const raw = String(values.get("commission_percent") ?? "").trim();
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/teachers/${teacherId}/commission/`, {
        method: "PUT",
        body: { commission_percent: raw === "" ? null : raw },
      });
      setActionMessage("Commission updated. It applies to future sales only.");
      await Promise.all([detailResource.reload(), reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to update commission.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div><h1 className="font-heading text-2xl font-bold text-slate-900">Teacher Management</h1><p className="mt-1 text-slate-600">Review applications, approve instructors, and manage teacher accounts. Teacher accounts are created by administrators.</p></div>
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      <div className="grid gap-4 sm:grid-cols-3">{[{ label: "Approved Teachers", value: approvedCount }, { label: "Pending Applications", value: pendingCount }, { label: "Teachers in current list", value: loading ? "—" : teachers.length }].map((stat) => <div key={stat.label} className="rounded-none border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{stat.label}</p><p className="mt-1 font-heading text-2xl font-bold text-slate-900">{stat.value}</p></div>)}</div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search teacher name or email..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-violet-500" /></div>
        <select value={approvalStatus} onChange={(event) => setApprovalStatus(event.target.value)} aria-label="Filter teacher approval status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="">All applications</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select>
      </div>
      <RequestNotice loading={loading} error={error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Teacher</th><th className="px-5 py-3 font-medium">Courses</th><th className="px-5 py-3 font-medium">Students</th><th className="px-5 py-3 font-medium">Commission</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{teachers.map((teacher) => <tr key={teacher.id} className="hover:bg-slate-50/50">
            <td className="px-5 py-4"><p className="font-medium text-slate-900">{teacher.name}</p><p className="text-xs text-slate-500">{teacher.email}</p></td>
            <td className="px-5 py-4 text-slate-700">{teacher.courses}</td><td className="px-5 py-4 text-slate-700">{teacher.students}</td><td className="px-5 py-4 text-slate-700">{teacher.commission_percent}%</td>
            <td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${stateStyle(teacher.approval_status)}`}>{teacher.approval_status}</span></td>
            <td className="px-5 py-4"><div className="flex justify-end gap-1">
              {teacher.approval_status === "pending" && <><button type="button" onClick={() => setDecision({ teacher, type: "approve" })} aria-label={`Approve ${teacher.name}`} className="rounded-none bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"><Check className="h-4 w-4" /></button><button type="button" onClick={() => setDecision({ teacher, type: "reject" })} aria-label={`Reject ${teacher.name}`} className="rounded-none bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"><X className="h-4 w-4" /></button></>}
              {teacher.approval_status === "approved" && <button type="button" onClick={() => setDecision({ teacher, type: "suspend" })} className="rounded-none border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700">Suspend</button>}
              {teacher.approval_status === "suspended" && <button type="button" onClick={() => setDecision({ teacher, type: "reactivate" })} className="rounded-none border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700">Reactivate</button>}
              <button type="button" onClick={() => setSelectedId(teacher.id)} aria-label={`View ${teacher.name}`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
            </div></td>
          </tr>)}
          {teachers.length === 0 && !loading && !error && <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No teachers match this filter.</td></tr>}
          </tbody>
        </table></div>
      </div>

      {decision && <div role="dialog" aria-modal="true" aria-label={`${decision.type} teacher`} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><form onSubmit={submitDecision} className="w-full max-w-md rounded-none bg-white p-5 shadow-xl"><h2 className="font-heading text-lg font-bold text-slate-900">{decision.type[0].toUpperCase() + decision.type.slice(1)} {decision.teacher.name}?</h2>{["reject", "suspend"].includes(decision.type) && <label className="mt-4 block text-sm font-medium text-slate-700">Reason<textarea required maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} rows={3} className="mt-1 w-full rounded-none border border-slate-200 p-3" /></label>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setDecision(null)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy || (["reject", "suspend"].includes(decision.type) && !note.trim())} className="rounded-none bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Confirm"}</button></div></form></div>}

      {selectedId && <div role="dialog" aria-modal="true" aria-label="Teacher profile" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><section className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-none bg-white p-5 shadow-xl"><div className="flex justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{detailResource.data?.name ?? "Teacher profile"}</h2><p className="text-sm text-slate-500">{detailResource.data?.email}</p></div><button type="button" onClick={() => setSelectedId(null)} className="text-sm font-semibold text-emerald-800 hover:underline">Close</button></div><div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>{detailResource.data && <div className="mt-4 space-y-4 text-sm text-slate-700"><p>{detailResource.data.headline}</p><p className="whitespace-pre-wrap">{detailResource.data.bio}</p><p>{detailResource.data.experience_years} years experience · {detailResource.data.qualifications}</p><p>{detailResource.data.course_summary.published} published of {detailResource.data.course_summary.total} courses</p><form onSubmit={(event) => void saveCommission(event, detailResource.data!.id)} className="flex flex-wrap items-end gap-2 border border-slate-100 p-3"><label className="text-xs font-medium text-slate-600">Commission % (blank = platform default)<input name="commission_percent" type="number" min="0" max="100" step="0.01" defaultValue={detailResource.data.commission_percent ?? ""} className="mt-1 block h-9 border border-slate-200 px-2 text-sm" /></label><button disabled={busy} className="h-9 bg-emerald-700 px-3 text-xs font-semibold text-white disabled:opacity-50">Save commission</button></form><div><h3 className="font-semibold text-slate-900">Documents</h3><ul className="mt-2 space-y-2">{detailResource.data.documents.map((document) => <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 border border-slate-100 p-3"><div><p>{document.original_name} · {document.kind}</p><p className="text-xs text-slate-500">{document.status}{document.review_note ? ` · ${document.review_note}` : ""}</p></div><div className="flex gap-2"><a href={document.url} target="_blank" rel="noreferrer" className="self-center font-semibold text-emerald-800 hover:underline">Open</a>{document.status === "pending" && <><button type="button" disabled={busy} onClick={() => void reviewDocument(document.id, "approve")} className="border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-800 disabled:opacity-50">Approve</button><button type="button" disabled={busy} onClick={() => void reviewDocument(document.id, "reject")} className="border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 disabled:opacity-50">Reject</button></>}</div></li>)}{detailResource.data.documents.length === 0 && <li>No documents on file.</li>}</ul></div></div>}</section></div>}
    </div>
  );
}
