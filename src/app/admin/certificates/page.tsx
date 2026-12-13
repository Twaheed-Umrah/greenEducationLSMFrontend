"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Award, Download, ShieldCheck, RotateCcw, Plus, X, Pencil, Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Certificate = {
  id: number;
  number: string;
  status: string;
  holder_name: string;
  user_email: string;
  course: { id: number };
  course_title: string;
  completed_on: string;
  issued_at: string;
  pdf_url: string | null;
  verify_url: string;
  verification_code: string;
  revoke_reason: string;
};
type Template = { id: number; name: string; course: number | null; heading: string; body_text: string; signer_name: string; signer_title: string; accent_color: string; is_default: boolean; is_active: boolean };
type Course = { id: number; title: string };
type BulkResult = { issued: number[]; skipped: { enrollment: number; reason: string }[] };

const certBadge = (status: string) => status === "active" ? "bg-emerald-50 text-emerald-700" : status === "revoked" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600";

export default function AdminCertificatesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [selectedCert, setSelectedCert] = useState<{ certificate: Certificate; action: "revoke" | "reissue" } | null>(null);
  const [enrollmentId, setEnrollmentId] = useState("");
  const [reason, setReason] = useState("");
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [templateDraft, setTemplateDraft] = useState({ name: "", course: "", heading: "Certificate of Completion", body_text: "This certifies that {{name}} has successfully completed {{course}}.", signer_name: "Learning Platform", signer_title: "Course Instructor", accent_color: "#6D28D9", is_default: false, is_active: true });
  const [bulkCourse, setBulkCourse] = useState("");
  const [bulkEnrollmentIds, setBulkEnrollmentIds] = useState("");
  const [bulkReason, setBulkReason] = useState("");
  const [onlyCompleted, setOnlyCompleted] = useState(true);
  const [bulkResult, setBulkResult] = useState<BulkResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);
  const query = params.toString();
  const certificateResource = useApiResource<Page<Certificate> | Certificate[]>(`/admin/certificates/${query ? `?${query}` : ""}`);
  const templatesResource = useApiResource<Template[]>("/admin/certificate-templates/", true, templatesOpen);
  const coursesResource = useApiResource<Page<Course> | Course[]>("/admin/courses/", true, templatesOpen || issueOpen);
  const certificates = listResults(certificateResource.data ?? []);
  const courses = listResults(coursesResource.data ?? []);
  const activeCount = certificates.filter((certificate) => certificate.status === "active").length;
  const revokedCount = certificates.filter((certificate) => certificate.status === "revoked").length;

  async function issueCertificate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const certificate = await request<Certificate>("/admin/certificates/issue/", {
        method: "POST",
        body: { enrollment_id: Number(enrollmentId), reason: reason.trim() },
      });
      setActionMessage(`Certificate ${certificate.number} issued.`);
      setIssueOpen(false);
      setEnrollmentId("");
      setReason("");
      await certificateResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to issue the certificate.");
    } finally {
      setBusy(false);
    }
  }

  async function certificateAction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCert) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const { certificate, action } = selectedCert;
      const result = await request<Certificate>(`/admin/certificates/${certificate.id}/${action}/`, {
        method: "POST",
        body: { reason: reason.trim() },
      });
      setActionMessage(action === "reissue" ? `Replacement certificate ${result.number} issued.` : `Certificate ${certificate.number} revoked.`);
      setSelectedCert(null);
      setReason("");
      await certificateResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to update the certificate.");
    } finally {
      setBusy(false);
    }
  }

  async function createTemplate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      const payload = {
        ...templateDraft,
        name: templateDraft.name.trim(),
        course: templateDraft.course ? Number(templateDraft.course) : null,
      };
      if (editingTemplate) {
        await request(`/admin/certificate-templates/${editingTemplate.id}/`, { method: "PATCH", body: payload });
      } else {
        await request("/admin/certificate-templates/", { method: "POST", body: payload });
      }
      setEditingTemplate(null);
      setTemplateDraft({ name: "", course: "", heading: "Certificate of Completion", body_text: "This certifies that {{name}} has successfully completed {{course}}.", signer_name: "Learning Platform", signer_title: "Course Instructor", accent_color: "#6D28D9", is_default: false, is_active: true });
      setActionMessage(editingTemplate ? "Certificate template updated." : "Certificate template created.");
      await templatesResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to save the template.");
    } finally {
      setBusy(false);
    }
  }

  async function bulkIssue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ids = bulkEnrollmentIds.trim() ? bulkEnrollmentIds.split(",").map((id) => Number(id.trim())) : undefined;
    if (ids?.some((id) => !Number.isInteger(id) || id < 1)) {
      setActionError("Enrollment IDs must be positive whole numbers, separated by commas.");
      return;
    }
    if (ids && ids.length > 1000) {
      setActionError("Choose at most 1,000 enrollments per bulk issue operation.");
      return;
    }
    setBusy(true);
    setActionError("");
    setActionMessage("");
    setBulkResult(null);
    try {
      const result = await request<BulkResult>("/admin/certificates/bulk-issue/", {
        method: "POST",
        body: { course_id: Number(bulkCourse), enrollment_ids: ids, only_completed: onlyCompleted, reason: bulkReason.trim() },
      });
      setBulkResult(result);
      setActionMessage(`Bulk issue finished: ${result.issued.length} issued, ${result.skipped.length} skipped.`);
      await certificateResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to bulk issue certificates.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteTemplate(template: Template) {
    if (!window.confirm(`Delete certificate template "${template.name}"?`)) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/admin/certificate-templates/${template.id}/`, { method: "DELETE" });
      setActionMessage("Certificate template deleted.");
      await templatesResource.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to delete certificate template.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-heading text-2xl font-bold text-slate-900">Certificate Management</h1><p className="mt-1 text-slate-600">Issue, revoke, reissue, and verify certificates in the platform registry.</p></div><div className="flex gap-2"><button type="button" onClick={() => setTemplatesOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"><Award className="h-4 w-4" /> Manage Templates</button><button type="button" onClick={() => setIssueOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"><Plus className="h-4 w-4" /> Issue Certificate</button></div></div>
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      <div className="grid gap-4 sm:grid-cols-3">{[{ label: "Certificates in current list", value: certificateResource.loading ? "—" : certificates.length }, { label: "Active", value: activeCount }, { label: "Revoked", value: revokedCount }].map((stat) => <div key={stat.label} className="rounded-none border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{stat.label}</p><p className="mt-1 font-heading text-2xl font-bold text-slate-900">{stat.value}</p></div>)}</div>

      {issueOpen && <form onSubmit={issueCertificate} className="grid gap-4 rounded-none border border-slate-200 bg-white p-5 sm:grid-cols-2"><h2 className="font-heading text-lg font-bold text-slate-900 sm:col-span-2">Issue from completed enrollment</h2><label className="text-sm font-medium text-slate-700">Enrollment ID<input required type="number" min={1} value={enrollmentId} onChange={(event) => setEnrollmentId(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3" /></label><label className="text-sm font-medium text-slate-700">Reason<input required maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3" /></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setIssueOpen(false)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy} className="rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Issuing..." : "Issue"}</button></div></form>}

      <form onSubmit={bulkIssue} className="grid gap-3 border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><h2 className="font-heading text-lg font-bold text-slate-900">Bulk issue certificates</h2><p className="mt-1 text-xs text-slate-500">The backend caps each operation at 1,000 enrollments. You can optionally target comma-separated enrollment IDs.</p></div>
        <label className="text-sm font-medium text-slate-700">Course<select required value={bulkCourse} onChange={(event) => setBulkCourse(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">Select a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Enrollment IDs (optional)<input value={bulkEnrollmentIds} onChange={(event) => setBulkEnrollmentIds(event.target.value)} placeholder="e.g. 12, 18, 35" className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Reason<input required maxLength={300} value={bulkReason} onChange={(event) => setBulkReason(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={onlyCompleted} onChange={(event) => setOnlyCompleted(event.target.checked)} /> Only completed enrollments</label>
        <div className="sm:col-span-2"><button type="submit" disabled={busy || !bulkCourse || !bulkReason.trim()} className="bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Issuing..." : "Issue certificates"}</button></div>
        {bulkResult && <div className="space-y-2 sm:col-span-2"><p className="text-sm font-semibold text-slate-800">{bulkResult.issued.length} issued · {bulkResult.skipped.length} skipped</p>{bulkResult.skipped.length > 0 && <ul className="max-h-40 space-y-1 overflow-auto text-xs text-amber-800">{bulkResult.skipped.map((item) => <li key={item.enrollment}>Enrollment #{item.enrollment}: {item.reason}</li>)}</ul>}</div>}
      </form>

      {templatesOpen && <section className="space-y-4 rounded-none border border-slate-200 bg-white p-5"><div><h2 className="font-heading text-lg font-bold text-slate-900">Certificate Templates</h2><RequestNotice loading={templatesResource.loading || coursesResource.loading} error={templatesResource.error ?? coursesResource.error} /></div><div className="grid gap-2 sm:grid-cols-2">{(templatesResource.data ?? []).map((template) => <div key={template.id} className="space-y-2 border border-slate-100 p-3"><div><p className="font-medium text-slate-900">{template.name}</p><p className="text-xs text-slate-500">{template.is_default ? "Default" : template.course ? `Course #${template.course}` : "Platform"} · {template.is_active ? "Active" : "Inactive"}</p></div><div className="flex gap-2"><button type="button" onClick={() => { setEditingTemplate(template); setTemplateDraft({ name: template.name, course: template.course ? String(template.course) : "", heading: template.heading, body_text: template.body_text, signer_name: template.signer_name, signer_title: template.signer_title, accent_color: template.accent_color, is_default: template.is_default, is_active: template.is_active }); }} className="inline-flex items-center gap-1 border border-slate-300 px-2 py-1 text-xs"><Pencil className="h-3 w-3" />Edit</button><button type="button" disabled={busy} onClick={() => void deleteTemplate(template)} className="inline-flex items-center gap-1 border border-rose-200 px-2 py-1 text-xs text-rose-700 disabled:opacity-50"><Trash2 className="h-3 w-3" />Delete</button></div></div>)}</div><form onSubmit={createTemplate} className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><h3 className="font-semibold text-slate-900 sm:col-span-2">{editingTemplate ? `Edit ${editingTemplate.name}` : "Create template"}</h3><label className="text-xs font-medium text-slate-700">Template name<input required maxLength={100} value={templateDraft.name} onChange={(event) => setTemplateDraft((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium text-slate-700">Course-specific template (optional)<select value={templateDraft.course} onChange={(event) => setTemplateDraft((current) => ({ ...current, course: event.target.value, is_default: event.target.value ? false : current.is_default }))} className="mt-1 h-9 w-full border border-slate-200 bg-white px-2 text-sm"><option value="">All courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Heading<input required maxLength={120} value={templateDraft.heading} onChange={(event) => setTemplateDraft((current) => ({ ...current, heading: event.target.value }))} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium text-slate-700">Body text<input required maxLength={300} value={templateDraft.body_text} onChange={(event) => setTemplateDraft((current) => ({ ...current, body_text: event.target.value }))} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium text-slate-700">Signer name<input maxLength={100} value={templateDraft.signer_name} onChange={(event) => setTemplateDraft((current) => ({ ...current, signer_name: event.target.value }))} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium text-slate-700">Signer title<input maxLength={100} value={templateDraft.signer_title} onChange={(event) => setTemplateDraft((current) => ({ ...current, signer_title: event.target.value }))} className="mt-1 h-9 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium text-slate-700">Accent color<input type="color" value={templateDraft.accent_color} onChange={(event) => setTemplateDraft((current) => ({ ...current, accent_color: event.target.value }))} className="mt-1 block h-9 w-20 border border-slate-200" /></label><label className="flex items-center gap-2 text-xs font-medium text-slate-700"><input type="checkbox" checked={templateDraft.is_default} disabled={Boolean(templateDraft.course)} onChange={(event) => setTemplateDraft((current) => ({ ...current, is_default: event.target.checked }))} />Default platform template</label><label className="flex items-center gap-2 text-xs font-medium text-slate-700"><input type="checkbox" checked={templateDraft.is_active} onChange={(event) => setTemplateDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label><div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={busy} className="bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : editingTemplate ? "Save changes" : "Create template"}</button>{editingTemplate && <button type="button" onClick={() => setEditingTemplate(null)} className="border border-slate-300 px-4 py-2 text-sm">Cancel edit</button>}</div></form></section>}

      <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, student, or course..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-violet-500" /></div><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter certificate status" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="revoked">Revoked</option><option value="superseded">Superseded</option></select></div>
      <RequestNotice loading={certificateResource.loading} error={certificateResource.error} />
      <div className="overflow-hidden rounded-none border border-slate-200 bg-white"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Certificate ID</th><th className="px-5 py-3 font-medium">Student</th><th className="px-5 py-3 font-medium">Course</th><th className="px-5 py-3 font-medium">Issued</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Actions</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{certificates.map((certificate) => <tr key={certificate.id}><td className="px-5 py-4 font-medium text-slate-900">{certificate.number}</td><td className="px-5 py-4 text-slate-700">{certificate.holder_name}<p className="text-xs text-slate-500">{certificate.user_email}</p></td><td className="px-5 py-4 text-slate-600">{certificate.course_title}</td><td className="px-5 py-4 text-slate-500">{new Date(certificate.issued_at).toLocaleDateString()}</td><td className="px-5 py-4"><span className={`rounded-none px-2.5 py-1 text-xs font-semibold ${certBadge(certificate.status)}`}>{certificate.status}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-1">{certificate.pdf_url && <a href={certificate.pdf_url} target="_blank" rel="noreferrer" className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Download certificate"><Download className="h-4 w-4" /></a>}<Link href={`/verify-certificate?code=${encodeURIComponent(certificate.verification_code)}`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Verify"><ShieldCheck className="h-4 w-4" /></Link>{certificate.status === "active" && <button type="button" onClick={() => setSelectedCert({ certificate, action: "revoke" })} className="rounded-none p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700" title="Revoke"><X className="h-4 w-4" /></button>}{certificate.status !== "active" && <button type="button" onClick={() => setSelectedCert({ certificate, action: "reissue" })} className="rounded-none p-2 text-slate-500 hover:bg-slate-100" title="Reissue"><RotateCcw className="h-4 w-4" /></button>}</div></td></tr>)}
          {certificates.length === 0 && !certificateResource.loading && !certificateResource.error && <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No certificates match this filter.</td></tr>}</tbody>
      </table></div></div>

      {selectedCert && <div role="dialog" aria-modal="true" aria-label={`${selectedCert.action} certificate`} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><form onSubmit={certificateAction} className="w-full max-w-md rounded-none bg-white p-5 shadow-xl"><h2 className="font-heading text-lg font-bold text-slate-900">{selectedCert.action === "revoke" ? "Revoke" : "Reissue"} {selectedCert.certificate.number}?</h2><label className="mt-4 block text-sm font-medium text-slate-700">Reason<textarea required maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} rows={3} className="mt-1 w-full rounded-none border border-slate-200 p-3" /></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setSelectedCert(null)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy} className="rounded-none bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Confirm"}</button></div></form></div>}
    </div>
  );
}
