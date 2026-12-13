"use client";

import { useState } from "react";
import { BarChart3, Download, FileText } from "lucide-react";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";
import { request } from "@/lib/api";

type Report = { key: string; title: string; description: string };
type ReportResult = {
  report: string;
  title: string;
  range: { from: string; to: string };
  columns: string[];
  rows: unknown[][];
  count: number;
};
type Dashboard = {
  users?: { new_month?: number; students?: number; teachers?: number };
  courses?: { published?: number; total?: number };
  enrollments?: { total?: number; completed?: number; today?: number };
  revenue?: { month?: string; total?: string; orders?: number };
  pending?: { courses?: number; teachers?: number; tickets?: number; refunds?: number; payouts?: number };
};
type ExportJob = {
  id: number;
  status: string;
  row_count: number;
  error: string | null;
  download_url: string | null;
  created_at: string;
};

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function AdminReportsPage() {
  const { data: reports, loading, error } = useApiResource<Report[]>("/admin/reports/");
  const { data: dashboard, error: dashboardError } = useApiResource<Dashboard>("/admin/dashboard/");
  const jobsResource = useApiResource<ExportJob[] | { results: ExportJob[] }>("/admin/reports/exports/");
  const { data: jobs, error: jobsError, reload: reloadJobs, setData: setJobs } = jobsResource;
  const [selected, setSelected] = useState<ReportResult | null>(null);
  const [working, setWorking] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const cards = [
    { label: "New Users (this month)", value: dashboard?.users?.new_month },
    { label: "Course Completions", value: dashboard?.enrollments?.completed },
    { label: "Published Courses", value: dashboard?.courses?.published },
    { label: "Revenue (this month)", value: dashboard?.revenue ? `₹${dashboard.revenue.month}` : "Restricted" },
  ];

  async function runReport(report: Report) {
    setWorking(report.key);
    setActionError("");
    setActionMessage("");
    try {
      setSelected(await request<ReportResult>(`/admin/reports/${encodeURIComponent(report.key)}/`));
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to run this report.");
    } finally {
      setWorking("");
    }
  }

  async function exportReport(report: Report) {
    setWorking(report.key);
    setActionError("");
    setActionMessage("");
    try {
      const job = await request<ExportJob>(`/admin/reports/${encodeURIComponent(report.key)}/export/`, {
        method: "POST",
        body: { fmt: "csv", params: {} },
      });
      setActionMessage(`Export #${job.id} ${job.status}. Refresh export status to check for its download.`);
      await reloadJobs();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to queue this export.");
    } finally {
      setWorking("");
    }
  }

  async function refreshJob(job: ExportJob) {
    setWorking(`job-${job.id}`);
    setActionError("");
    setActionMessage("");
    try {
      const updated = await request<ExportJob>(`/admin/reports/exports/${job.id}/`);
      setJobs((current) => Array.isArray(current)
        ? current.map((item) => item.id === job.id ? updated : item)
        : current && "results" in current
          ? { ...current, results: current.results.map((item) => item.id === job.id ? updated : item) }
          : current);
      setActionMessage(`Export #${updated.id} is ${updated.status}.`);
      await reloadJobs();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to refresh export status.");
    } finally {
      setWorking("");
    }
  }

  const jobRows: ExportJob[] = Array.isArray(jobs)
    ? jobs
    : jobs && "results" in jobs
      ? jobs.results
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="mt-1 text-slate-600">Platform insights and downloadable reports from current learning data.</p>
        </div>
        <button
          type="button"
          onClick={() => reloadJobs()}
          className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <BarChart3 className="h-4 w-4" /> Refresh export status
        </button>
      </div>

      {dashboardError && <p role="alert" className="text-sm text-rose-700">{dashboardError}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-none border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-1 font-heading text-xl font-bold text-slate-900">
              {card.value === undefined ? "—" : card.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Available Reports</h2>
        <RequestNotice loading={loading} error={error} />
        {reports && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((report) => (
              <article key={report.key} className="flex flex-col justify-between gap-4 rounded-none border border-slate-200 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{report.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{report.description}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={Boolean(working)}
                    onClick={() => runReport(report)}
                    className="inline-flex items-center gap-1 rounded-none border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <FileText className="h-3.5 w-3.5" /> View
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(working)}
                    onClick={() => exportReport(report)}
                    className="inline-flex items-center gap-1 rounded-none bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" /> {working === report.key ? "Working..." : "Export CSV"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}

      {selected && (
        <section className="overflow-hidden rounded-none border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-heading text-lg font-bold text-slate-900">{selected.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {selected.range.from} to {selected.range.to} · {selected.count} rows
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>{selected.columns.map((column, index) => <th key={`${column}-${index}`} className="px-4 py-3 font-medium">{column}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selected.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {selected.columns.map((_, columnIndex) => (
                      <td key={columnIndex} className="px-4 py-3 text-slate-700">{display(row[columnIndex])}</td>
                    ))}
                  </tr>
                ))}
                {selected.rows.length === 0 && (
                  <tr><td colSpan={Math.max(selected.columns.length, 1)} className="px-4 py-8 text-center text-slate-500">No rows in this report for the selected period.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-slate-900">Recent Exports</h2>
          <button type="button" onClick={() => reloadJobs()} className="text-sm font-semibold text-violet-700 hover:underline">Refresh</button>
        </div>
        {jobsError && <p role="alert" className="mt-3 text-sm text-rose-700">{jobsError}</p>}
        <div className="mt-4 space-y-3">
          {jobRows.map((job) => (
            <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 border border-slate-100 p-4">
              <div>
                <p className="text-sm font-medium text-slate-900">Export #{job.id} · {job.status}</p>
                <p className="text-xs text-slate-500">{job.row_count} rows · {new Date(job.created_at).toLocaleString()}</p>
                {job.error && <p className="mt-1 text-xs text-rose-700">{job.error}</p>}
              </div>
              <div className="flex items-center gap-3">
                {!job.download_url && <button type="button" disabled={Boolean(working)} onClick={() => void refreshJob(job)} className="text-sm font-semibold text-violet-700 hover:underline disabled:opacity-50">{working === `job-${job.id}` ? "Refreshing..." : "Refresh status"}</button>}
                {job.download_url && <a href={job.download_url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-violet-700 hover:underline">Download</a>}
              </div>
            </div>
          ))}
          {jobRows.length === 0 && !jobsError && <p className="text-sm text-slate-500">No exports have been requested.</p>}
        </div>
      </section>
    </div>
  );
}
