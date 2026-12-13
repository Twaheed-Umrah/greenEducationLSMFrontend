"use client";

import { Award, Download, Share2, ShieldCheck } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { useState } from "react";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Certificate = {
  id: number;
  number: string;
  status: string;
  holder_name: string;
  course_title: string;
  completed_on: string;
  score_percent: string | null;
  issued_at: string;
  verification_code: string;
  verify_url: string;
  pdf_url: string | null;
};

type EnrolledCourse = {
  enrollment_id: number;
  course: { id: number; title: string };
  progress_percent: string;
  display_status: string;
};

export default function CertificatesPage() {
  const { data: certificatesData, loading, error } = useApiResource<Certificate[]>("/certificates/");
  const [shareError, setShareError] = useState("");
  const [sharingId, setSharingId] = useState<number | null>(null);
  const { data: coursesData } = useApiResource<Page<EnrolledCourse> | EnrolledCourse[]>("/my-courses/");
  const certificates = certificatesData ?? [];
  const inProgress = listResults(coursesData ?? []).filter((course) => course.display_status !== "completed");
  async function shareOnLinkedIn(certificate: Certificate) {
    setSharingId(certificate.id);
    setShareError("");
    try {
      const result = await request<{ add_to_profile_url: string }>(`/certificates/${certificate.id}/linkedin/`);
      window.open(result.add_to_profile_url, "_blank", "noopener,noreferrer");
    } catch (reason) {
      setShareError(reason instanceof Error ? reason.message : "Unable to prepare certificate sharing.");
    } finally {
      setSharingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Certificates</h1>
        <p className="mt-1 text-slate-600">View, download, share, and verify your earned certificates.</p>
      </div>
      <RequestNotice loading={loading} error={error} />
      {shareError && <p role="alert" className="text-sm text-rose-700">{shareError}</p>}

      {certificates.length > 0 ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {certificates.map((c) => (
            <div key={c.id} className="overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-5 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-emerald-100">Certificate of Achievement</p>
                    <h3 className="mt-1 font-heading text-lg font-bold">{c.course_title}</h3>
                  </div>
                  <Award className="h-8 w-8 text-emerald-100" />
                </div>
                <p className="mt-4 text-sm text-emerald-50">Awarded to <span className="font-semibold text-white">{c.holder_name}</span> · {new Date(c.issued_at).toLocaleDateString()}</p>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-slate-500">Certificate ID</p><p className="font-medium text-slate-800">{c.number}</p></div>
                  <div><p className="text-xs text-slate-500">Score</p><p className="font-medium text-slate-800">{c.score_percent ? `${c.score_percent}%` : "Completed"}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {c.pdf_url && <a href={c.pdf_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Download className="h-4 w-4" /> Download PDF</a>}
                  <a href={c.verify_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Share2 className="h-4 w-4" /> Share</a>
                  {c.status === "active" && <button type="button" disabled={sharingId === c.id} onClick={() => void shareOnLinkedIn(c)} className="inline-flex items-center gap-2 rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{sharingId === c.id ? "Preparing..." : "Add to LinkedIn"}</button>}
                  <a href={`/verify-certificate?code=${encodeURIComponent(c.verification_code)}`} className="inline-flex items-center gap-2 rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ShieldCheck className="h-4 w-4" /> Verify</a>
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Certificates in progress</h2>
        <p className="mt-1 text-sm text-slate-500">Meet the completion criteria to unlock your certificate.</p>
        <div className="mt-4 space-y-4">
          {inProgress.map((p) => (
            <div key={p.enrollment_id} className="rounded-none border border-slate-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{p.course.title}</p>
                <span className="text-sm font-semibold text-emerald-700">{Number(p.progress_percent)}% complete</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-none bg-slate-100"><div className="h-full rounded-none bg-emerald-500" style={{ width: `${Number(p.progress_percent)}%` }} /></div>
              <p className="mt-2 text-xs text-slate-500">Continue learning to meet the course completion requirements.</p>
            </div>
          ))}
          {!inProgress.length && <p className="py-2 text-sm text-slate-500">No certificates are currently in progress.</p>}
        </div>
      </section>
    </div>
  );
}
