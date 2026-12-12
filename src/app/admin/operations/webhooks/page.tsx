"use client";

import { useState } from "react";
import { listResults, request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Webhook = { id: number; url: string; events: string[]; is_active: boolean; last_status: string; created_at: string };
type CreatedWebhook = Webhook & { secret: string; secret_notice: string };
type Draft = { url: string; events: string[]; is_active: boolean };
const eventOptions = ["webhook.test", "enrollment.created", "certificate.issued"];
const emptyDraft: Draft = { url: "", events: [], is_active: true };

export default function AdminWebhooksPage() {
  const resource = useApiResource<Webhook[]>("/admin/webhooks/");
  const endpoints = listResults(resource.data ?? []);
  const [editing, setEditing] = useState<Webhook | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [oneTimeSecret, setOneTimeSecret] = useState("");
  const [secretNotice, setSecretNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function resetEditor() { setEditing(null); setDraft(emptyDraft); setError(""); }
  async function editEndpoint(item: Webhook) {
    setBusyId(item.id); setError("");
    try {
      const current = await request<Webhook>(`/admin/webhooks/${item.id}/`);
      setEditing(current); setDraft({ url: current.url, events: current.events, is_active: current.is_active });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load webhook endpoint."); }
    finally { setBusyId(null); }
  }
  async function saveEndpoint(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice(""); setOneTimeSecret(""); setSecretNotice("");
    try {
      if (editing) {
        await request<Webhook>(`/admin/webhooks/${editing.id}/`, { method: "PATCH", body: draft });
        setNotice("Webhook endpoint updated."); resetEditor();
      } else {
        const created = await request<CreatedWebhook>("/admin/webhooks/", { method: "POST", body: draft });
        setOneTimeSecret(created.secret); setSecretNotice(created.secret_notice); setNotice("Webhook endpoint created. Copy and store the signing secret now; it cannot be shown again."); resetEditor();
      }
      await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save webhook endpoint."); }
    finally { setBusy(false); }
  }
  async function rotateSecret(item: Webhook) {
    if (!window.confirm(`Rotate the signing secret for ${item.url}? The old secret will stop verifying signatures immediately.`)) return;
    setBusyId(item.id); setError(""); setNotice(""); setOneTimeSecret("");
    try {
      const result = await request<{ secret: string; secret_notice: string }>(`/admin/webhooks/${item.id}/rotate-secret/`, { method: "POST" });
      setOneTimeSecret(result.secret); setSecretNotice(result.secret_notice); setNotice("Signing secret rotated. Copy it now; it cannot be shown again.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to rotate the secret."); }
    finally { setBusyId(null); }
  }
  async function testEndpoint(item: Webhook) {
    if (!window.confirm(`Send a signed test event to ${item.url}? This makes an outbound request to the configured endpoint.`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try {
      const result = await request<{ result: string }>(`/admin/webhooks/${item.id}/test/`, { method: "POST" });
      setNotice(`Test delivery result: ${result.result}`); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to test webhook endpoint."); }
    finally { setBusyId(null); }
  }
  async function deleteEndpoint(item: Webhook) {
    if (!window.confirm(`Delete webhook endpoint ${item.url}?`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try { await request<void>(`/admin/webhooks/${item.id}/`, { method: "DELETE" }); if (editing?.id === item.id) resetEditor(); setNotice("Webhook endpoint deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete webhook endpoint."); }
    finally { setBusyId(null); }
  }
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Platform operations · integrations</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Outbound webhooks</h1><p className="mt-1 text-slate-600">Manage HTTPS subscribers and signed event delivery. Secrets are only returned once and never appear in the endpoint list.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {oneTimeSecret && <section className="space-y-2 border border-amber-300 bg-amber-50 p-4"><h2 className="font-semibold text-amber-950">One-time signing secret</h2><p className="text-sm text-amber-900">{secretNotice}</p><code className="block overflow-x-auto rounded bg-white p-3 text-xs text-slate-900">{oneTimeSecret}</code><button type="button" onClick={() => { if (!navigator.clipboard?.writeText) { setError("Clipboard is unavailable; copy the secret manually."); return; } void navigator.clipboard.writeText(oneTimeSecret).then(() => setNotice("Signing secret copied to clipboard.")).catch(() => setError("Clipboard access was denied; copy the secret manually.")); }} className="border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-900">Copy secret</button><button type="button" onClick={() => setOneTimeSecret("")} className="ml-2 px-3 py-1.5 text-xs text-slate-700">Hide secret</button></section>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section className="space-y-3">{endpoints.map((item) => <article key={item.id} className="space-y-3 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0"><h2 className="break-all font-semibold text-slate-900">{item.url}</h2><p className="mt-1 text-xs text-slate-500">{item.is_active ? "Active" : "Inactive"} · last delivery: {item.last_status || "none"} · created {new Date(item.created_at).toLocaleDateString()}</p></div><span className="text-xs text-slate-500">#{item.id}</span></div><p className="text-xs text-slate-600">Events: {item.events.length ? item.events.join(", ") : "all supported events"}</p><div className="flex flex-wrap gap-2"><button type="button" disabled={busyId === item.id} onClick={() => void editEndpoint(item)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === item.id} onClick={() => void testEndpoint(item)} className="border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-800 disabled:opacity-40">Send test</button><button type="button" disabled={busyId === item.id} onClick={() => void rotateSecret(item)} className="border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 disabled:opacity-40">Rotate secret</button><button type="button" disabled={busyId === item.id} onClick={() => void deleteEndpoint(item)} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40">Delete</button></div></article>)}{!resource.loading && !resource.error && endpoints.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No webhook endpoints configured.</p>}</section>
        <form onSubmit={saveEndpoint} className="space-y-4 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold">{editing ? `Edit endpoint #${editing.id}` : "Register endpoint"}</h2><label className="block text-xs font-medium text-slate-700">HTTPS endpoint URL<input required type="url" maxLength={500} placeholder="https://example.com/webhooks/lms" value={draft.url} onChange={(event) => setDraft((current) => ({ ...current, url: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /><span className="mt-1 block text-xs text-slate-500">Server validation rejects private, loopback, and unsafe destinations.</span></label><fieldset className="space-y-2"><legend className="text-xs font-medium text-slate-700">Events (none = all supported events)</legend>{eventOptions.map((item) => <label key={item} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.events.includes(item)} onChange={(event) => setDraft((current) => ({ ...current, events: event.target.checked ? [...current.events, item] : current.events.filter((value) => value !== item) }))} />{item}</label>)}</fieldset><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label><div className="flex gap-2"><button disabled={busy} className="flex-1 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save endpoint" : "Create endpoint"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div></form>
      </div>
    </div>
  );
}
