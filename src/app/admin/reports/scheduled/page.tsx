"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Report = { key: string; title: string; description: string };
type Scheduled = { id: number; name: string; report: string; params: Record<string, string>; fmt: "csv" | "xlsx" | "pdf"; recipients: string[]; frequency: "daily" | "weekly" | "monthly"; next_run_at: string; last_run_at: string | null; last_status: string; is_active: boolean };
type Draft = { name: string; report: string; fmt: Scheduled["fmt"]; recipients: string; frequency: Scheduled["frequency"]; next_run_at: string; days: string; from: string; to: string; is_active: boolean };
const emptyDraft: Draft = { name: "", report: "", fmt: "csv", recipients: "", frequency: "weekly", next_run_at: "", days: "30", from: "", to: "", is_active: true };
function localDateValue(value: string) { if (!value) return ""; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }

export default function AdminScheduledReportsPage() {
  const reportsResource = useApiResource<Report[]>("/admin/reports/");
  const resource = useApiResource<Page<Scheduled> | Scheduled[]>("/admin/reports/scheduled/");
  const reports = listResults(reportsResource.data ?? []);
  const schedules = listResults(resource.data ?? []);
  const [editing, setEditing] = useState<Scheduled | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function resetEditor() { setEditing(null); setDraft({ ...emptyDraft, report: reports[0]?.key ?? "" }); setError(""); }
  function editSchedule(item: Scheduled) {
    setEditing(item);
    setDraft({ name: item.name, report: item.report, fmt: item.fmt, recipients: item.recipients.join(", "), frequency: item.frequency, next_run_at: localDateValue(item.next_run_at), days: item.params.days ?? "30", from: item.params.from ?? "", to: item.params.to ?? "", is_active: item.is_active });
    setError("");
  }
  async function saveSchedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const recipients = [...new Set(draft.recipients.split(/[,\s;]+/).map((value) => value.trim().toLowerCase()).filter(Boolean))];
    if (!recipients.length || recipients.length > 10) { setError("Enter 1–10 active staff email addresses."); return; }
    const params = draft.from || draft.to
      ? { ...(draft.from ? { from: draft.from } : {}), ...(draft.to ? { to: draft.to } : {}) }
      : { ...(draft.days ? { days: draft.days } : {}) };
    if (draft.from && draft.to && draft.from > draft.to) { setError("The report start date cannot be after its end date."); return; }
    if (!draft.next_run_at || new Date(draft.next_run_at) <= new Date()) { setError("Choose a future next-run date and time."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { name: draft.name.trim(), report: draft.report, params, fmt: draft.fmt, recipients, frequency: draft.frequency, next_run_at: new Date(draft.next_run_at).toISOString(), is_active: draft.is_active };
      if (editing) await request<Scheduled>(`/admin/reports/scheduled/${editing.id}/`, { method: "PATCH", body: payload });
      else await request<Scheduled>("/admin/reports/scheduled/", { method: "POST", body: payload });
      setNotice(editing ? "Scheduled report updated." : "Report schedule created.");
      resetEditor(); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save scheduled report."); }
    finally { setBusy(false); }
  }
  async function deleteSchedule(item: Scheduled) {
    if (!window.confirm(`Delete schedule "${item.name}"?`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try { await request<void>(`/admin/reports/scheduled/${item.id}/`, { method: "DELETE" }); if (editing?.id === item.id) resetEditor(); setNotice("Scheduled report deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete schedule."); }
    finally { setBusyId(null); }
  }
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-violet-700">Reporting</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Scheduled reports</h1><p className="mt-1 text-slate-600">Schedule recurring CSV, Excel, or PDF emails to active staff accounts only.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)]">
        <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{schedules.map((item) => <article key={item.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{item.name}</h2><p className="text-sm text-slate-600">{reports.find((report) => report.key === item.report)?.title ?? item.report} · {item.frequency} · {item.fmt.toUpperCase()}</p></div><span className="text-xs text-slate-500">{item.is_active ? "Active" : "Inactive"}</span></div><p className="text-xs text-slate-500">Next: {new Date(item.next_run_at).toLocaleString()} · last run: {item.last_run_at ? new Date(item.last_run_at).toLocaleString() : "never"} · {item.last_status || "no status"}</p><p className="text-xs text-slate-500">Recipients: {item.recipients.join(", ")}</p><div className="flex gap-2"><button type="button" onClick={() => editSchedule(item)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === item.id} onClick={() => void deleteSchedule(item)} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40">Delete</button></div></article>)}{!resource.loading && !resource.error && schedules.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No scheduled reports configured.</p>}</section>
        <form onSubmit={saveSchedule} className="space-y-3 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold">{editing ? `Edit schedule #${editing.id}` : "Create schedule"}</h2><RequestNotice loading={reportsResource.loading} error={reportsResource.error} />
          <label className="block text-xs font-medium">Schedule name<input required maxLength={120} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium">Report<select required value={draft.report} onChange={(event) => setDraft((current) => ({ ...current, report: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Select a report</option>{reports.map((report) => <option key={report.key} value={report.key}>{report.title}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Format<select value={draft.fmt} onChange={(event) => setDraft((current) => ({ ...current, fmt: event.target.value as Scheduled["fmt"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2 text-sm"><option value="csv">CSV</option><option value="xlsx">Excel</option><option value="pdf">PDF</option></select></label><label className="text-xs font-medium">Frequency<select value={draft.frequency} onChange={(event) => setDraft((current) => ({ ...current, frequency: event.target.value as Scheduled["frequency"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2 text-sm"><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label></div>
          <label className="block text-xs font-medium">Staff recipients (comma or whitespace separated, max 10)<textarea required rows={2} value={draft.recipients} onChange={(event) => setDraft((current) => ({ ...current, recipients: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <label className="block text-xs font-medium">Next run<input required type="datetime-local" value={draft.next_run_at} onChange={(event) => setDraft((current) => ({ ...current, next_run_at: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <div className="grid grid-cols-3 gap-2"><label className="text-xs font-medium">Relative days<input type="number" min="1" max="366" value={draft.days} onChange={(event) => setDraft((current) => ({ ...current, days: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium">From (optional)<input type="date" value={draft.from} onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium">To (optional)<input type="date" value={draft.to} onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-2 text-sm" /></label></div>
          <p className="text-xs text-slate-500">The API validates that recipients are active staff, schedule time is in the future, and date ranges are valid. Financial report permissions are also enforced by the backend.</p>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label>
          <div className="flex gap-2"><button disabled={busy || reports.length === 0} className="flex-1 bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create schedule"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
        </form>
      </div>
    </div>
  );
}
