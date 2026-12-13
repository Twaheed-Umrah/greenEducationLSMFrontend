"use client";

import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type TeacherCertificate = {
  id: number;
  number: string;
  status: string;
  holder_name: string;
  user_email: string;
  course: { id: number };
  course_title: string;
  issued_at: string;
  verify_url: string;
  pdf_url: string | null;
};

export default function TeacherCertificatesPage() {
  const [course, setCourse] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const params = new URLSearchParams();
  if (course) params.set("course", course);
  if (status) params.set("status", status);
  const query = params.toString();
  const resource = useApiResource<Page<TeacherCertificate> | TeacherCertificate[]>(`/teacher/certificates/${query ? `?${query}` : ""}`);
  const certificates = listResults(resource.data ?? []);

  async function shareToLinkedIn(item: TeacherCertificate) {
    setBusyId(item.id);
    setError("");
    try {
      const result = await request<{ add_to_profile_url: string }>(`/certificates/${item.id}/linkedin/`);
      window.open(result.add_to_profile_url, "_blank", "noopener,noreferrer");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to prepare the LinkedIn certificate share.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Teaching</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course certificates</h1><p className="mt-1 text-slate-600">View certificates earned by learners in courses you teach.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Course ID<input type="number" min="1" value={course} onChange={(event) => setCourse(event.target.value)} placeholder="All your courses" className="mt-1 h-10 w-full border border-slate-200 px-3" /></label><label className="text-sm font-medium text-slate-700">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">All statuses</option><option value="active">Active</option><option value="revoked">Revoked</option><option value="superseded">Superseded</option></select></label></div>
      <RequestNotice loading={resource.loading} error={resource.error} />
      <section className="overflow-hidden border border-slate-200 bg-white">
        <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3 font-medium">Certificate</th><th className="px-4 py-3 font-medium">Learner</th><th className="px-4 py-3 font-medium">Course</th><th className="px-4 py-3 font-medium">Issued</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 text-right font-medium">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{certificates.map((item) => <tr key={item.id}><td className="px-4 py-3 font-medium text-slate-900">{item.number}</td><td className="px-4 py-3">{item.holder_name}<p className="text-xs text-slate-500">{item.user_email}</p></td><td className="px-4 py-3">{item.course_title}</td><td className="px-4 py-3 text-slate-500">{new Date(item.issued_at).toLocaleDateString()}</td><td className="px-4 py-3 capitalize">{item.status}</td><td className="px-4 py-3"><div className="flex justify-end gap-2">{item.pdf_url && <a href={item.pdf_url} target="_blank" rel="noreferrer" className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">PDF</a>}<button type="button" disabled={busyId === item.id || item.status !== "active"} onClick={() => void shareToLinkedIn(item)} className="inline-flex items-center gap-1 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-800 disabled:opacity-40"><ExternalLink className="h-3.5 w-3.5" />{busyId === item.id ? "Preparing..." : "LinkedIn"}</button></div></td></tr>)}{certificates.length === 0 && !resource.loading && !resource.error && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500"><Search className="mx-auto mb-2 h-5 w-5" />No certificates match these filters.</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
