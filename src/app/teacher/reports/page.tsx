"use client";

import { useState } from "react";
import { BarChart3, Download, FileText } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Report = { key: string; title: string; description: string };
type Result = { report: string; title: string; range: { from: string; to: string }; columns: string[]; rows: unknown[][]; count: number };
type ExportJob = { id: number; kind: string; fmt: string; params: Record<string, unknown>; status: string; row_count: number; error: string | null; expires_at: string | null; created_at: string; download_url: string | null };
type Course = { id: number; title: string };
function display(value: unknown) { if (value === null || value === undefined || value === "") return "—"; if (typeof value === "object") return JSON.stringify(value); return String(value); }

export default function TeacherReportsPage() {
  const reportsResource = useApiResource<Report[]>("/teacher/reports/");
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const jobsResource = useApiResource<Page<ExportJob> | ExportJob[]>("/teacher/reports/exports/");
  const reports = listResults(reportsResource.data ?? []);
  const courses = listResults(coursesResource.data ?? []);
  const jobs = listResults(jobsResource.data ?? []);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [courseId, setCourseId] = useState("");
  const [selected, setSelected] = useState<Result | null>(null);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function reportParams() {
    return { ...(from ? { from } : {}), ...(to ? { to } : {}), ...(courseId ? { course: courseId } : {}) };
  }
  async function viewReport(report: Report) {
    setWorking(report.key); setError(""); setNotice("");
    try {
      const params = new URLSearchParams(reportParams());
      setSelected(await request<Result>(`/teacher/reports/${encodeURIComponent(report.key)}/${params.size ? `?${params}` : ""}`));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to run this report."); }
    finally { setWorking(""); }
  }
  async function exportReport(report: Report) {
    setWorking(report.key); setError(""); setNotice("");
    try {
      const job = await request<ExportJob>(`/teacher/reports/${encodeURIComponent(report.key)}/export/`, { method: "POST", body: { fmt: "csv", params: reportParams() } });
      setNotice(`Export #${job.id} is ${job.status}. Refresh export jobs to check availability.`);
      await jobsResource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to queue this report export."); }
    finally { setWorking(""); }
  }
  async function refreshJob(job: ExportJob) {
    setWorking(`job-${job.id}`); setError("");
    try {
      const updated = await request<ExportJob>(`/teacher/reports/exports/${job.id}/`);
      setNotice(`Export #${updated.id}: ${updated.status}${updated.error ? ` — ${updated.error}` : ""}`);
      await jobsResource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to refresh export status."); }
    finally { setWorking(""); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Teaching</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course reports</h1><p className="mt-1 text-slate-600">Run reports scoped to your teaching data and queue CSV exports.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">{notice}</p>}
      <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-medium text-slate-600">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm" /></label><label className="text-xs font-medium text-slate-600">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm" /></label><label className="text-xs font-medium text-slate-600">Course scope (optional)<select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All my courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label></div>
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      <section className="space-y-3"><h2 className="font-heading text-lg font-bold text-slate-900">Available reports</h2><RequestNotice loading={reportsResource.loading} error={reportsResource.error} /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{reports.map((report) => <article key={report.key} className="flex flex-col justify-between gap-4 border border-slate-200 bg-white p-4"><div><h3 className="font-semibold text-slate-900">{report.title}</h3><p className="mt-1 text-xs text-slate-500">{report.description}</p></div><div className="flex gap-2"><button type="button" disabled={Boolean(working)} onClick={() => void viewReport(report)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"><FileText className="h-3.5 w-3.5" />View</button><button type="button" disabled={Boolean(working)} onClick={() => void exportReport(report)} className="inline-flex items-center gap-1 bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"><Download className="h-3.5 w-3.5" />{working === report.key ? "Working…" : "Export CSV"}</button></div></article>)}</div>{reports.length === 0 && !reportsResource.loading && !reportsResource.error && <p className="border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">No teacher reports are available.</p>}</section>
      {selected && <section className="overflow-hidden border border-slate-200 bg-white"><div className="border-b border-slate-100 p-5"><h2 className="font-heading text-lg font-bold">{selected.title}</h2><p className="text-sm text-slate-500">{selected.range.from} to {selected.range.to} · {selected.count} rows</p></div><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{selected.columns.map((column, index) => <th key={`${column}-${index}`} className="px-4 py-3">{column}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{selected.rows.map((row, rowIndex) => <tr key={rowIndex}>{selected.columns.map((_, columnIndex) => <td key={columnIndex} className="px-4 py-3">{display(row[columnIndex])}</td>)}</tr>)}{selected.rows.length === 0 && <tr><td colSpan={Math.max(selected.columns.length, 1)} className="px-4 py-8 text-center text-slate-500">No report rows for this date range.</td></tr>}</tbody></table></div></section>}
      <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-slate-900">Export jobs</h2><button type="button" onClick={() => void jobsResource.reload()} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700"><BarChart3 className="h-4 w-4" />Refresh</button></div><RequestNotice loading={jobsResource.loading} error={jobsResource.error} />{jobs.map((job) => <article key={job.id} className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white p-4"><div><p className="font-medium text-slate-900">Export #{job.id} · {job.status} · {job.fmt.toUpperCase()}</p><p className="text-xs text-slate-500">{job.row_count} rows · {new Date(job.created_at).toLocaleString()}{job.expires_at ? ` · expires ${new Date(job.expires_at).toLocaleString()}` : ""}</p>{job.error && <p className="text-xs text-rose-700">{job.error}</p>}</div><div className="flex gap-3">{!job.download_url && <button type="button" disabled={Boolean(working)} onClick={() => void refreshJob(job)} className="text-xs font-semibold text-blue-700 disabled:opacity-40">{working === `job-${job.id}` ? "Refreshing…" : "Refresh status"}</button>}{job.download_url && <a href={job.download_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 underline">Download</a>}</div></article>)}{jobs.length === 0 && !jobsResource.loading && !jobsResource.error && <p className="border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">No exports requested yet.</p>}</section>
    </div>
  );
}
