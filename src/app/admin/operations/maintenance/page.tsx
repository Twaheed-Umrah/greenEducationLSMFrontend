"use client";

import { useState } from "react";
import { request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Maintenance = { enabled: boolean; message: string };
export default function AdminMaintenancePage() {
  const resource = useApiResource<Maintenance>("/admin/maintenance/");
  const [messageDraft, setMessageDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = resource.data;
  async function save(enabled: boolean) {
    if (!state) return;
    if (!window.confirm(`${enabled ? "Enable" : "disable"} maintenance mode? ${enabled ? "Public endpoints may return 503; staff and payment webhooks remain available." : "Public traffic will be enabled."}`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await request<Maintenance>("/admin/maintenance/", { method: "PUT", body: { enabled, ...(messageDraft !== null ? { message: messageDraft.trim() } : {}) } });
      resource.setData(updated); setMessageDraft(null); setNotice(`Maintenance mode ${updated.enabled ? "enabled" : "disabled"}.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update maintenance mode."); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-amber-700">Platform operations</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Maintenance mode</h1><p className="mt-1 text-slate-600">Control public-site availability with a clear message. Authentication, staff routes, and payment callbacks have backend exceptions.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {state && <section className="space-y-5 border border-slate-200 bg-white p-6"><div className={`border p-4 ${state.enabled ? "border-amber-300 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}><p className="text-xs font-semibold uppercase text-slate-600">Current state</p><p className="mt-1 text-xl font-bold">{state.enabled ? "Maintenance enabled" : "Public site online"}</p><p className="mt-1 text-sm text-slate-700">{state.message}</p></div><label className="block text-sm font-medium text-slate-700">Public maintenance message<textarea maxLength={300} rows={3} value={messageDraft ?? state.message} onChange={(event) => setMessageDraft(event.target.value)} className="mt-1 w-full border border-slate-200 p-3" /></label><div className="flex flex-wrap gap-3"><button type="button" disabled={busy || state.enabled} onClick={() => void save(true)} className="bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Enable maintenance</button><button type="button" disabled={busy || !state.enabled} onClick={() => void save(false)} className="bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Disable maintenance</button></div><p className="text-xs text-slate-500">The backend requires an explicit confirmation; settings and toggle permissions are enforced server-side.</p></section>}
    </div>
  );
}
