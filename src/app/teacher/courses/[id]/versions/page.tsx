"use client";

import { useParams } from "next/navigation";
import { History } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CourseVersion = {
  id: number;
  number: number;
  note: string;
  created_by: number | null;
  created_at: string;
  snapshot: Record<string, unknown>;
};

export default function CourseVersionsPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const validId = Number.isSafeInteger(courseId) && courseId > 0;
  const resource = useApiResource<Page<CourseVersion> | CourseVersion[]>(
    validId ? `/teacher/courses/${courseId}/versions/` : null,
  );
  const versions = listResults(resource.data ?? []);

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Course authoring</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Version history</h1><p className="mt-1 text-slate-600">Saved snapshots for course {validId ? `#${courseId}` : ""}. Versions are read-only records.</p></header>
      {!validId && <p role="alert" className="text-sm text-rose-700">Invalid course identifier.</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {versions.length ? <div className="space-y-3">{versions.map((version) => <details key={version.id} className="border border-slate-200 bg-white p-5">
        <summary className="flex cursor-pointer list-none items-center gap-3"><History className="h-5 w-5 text-emerald-700" /><span className="font-heading font-bold text-slate-900">Version {version.number}</span><span className="text-sm text-slate-500">{new Date(version.created_at).toLocaleString()}</span></summary>
        <div className="mt-4 border-t border-slate-100 pt-4"><p className="text-sm text-slate-700">{version.note || "No change note provided."}</p><pre className="mt-3 max-h-[28rem] overflow-auto bg-slate-50 p-4 text-xs text-slate-700">{JSON.stringify(version.snapshot, null, 2)}</pre></div>
      </details>)}</div> : !resource.loading && !resource.error ? <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No saved course versions are available.</p> : null}
    </div>
  );
}
