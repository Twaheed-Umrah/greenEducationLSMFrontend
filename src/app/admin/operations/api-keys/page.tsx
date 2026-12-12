"use client";

import { useState } from "react";
import { listResults, request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type ApiKey = { id: number; name: string; prefix: string; scopes: string[]; is_active: boolean; last_used_at: string | null; created_at: string };
type CreatedKey = ApiKey & { key: string; key_notice: string };
const allowedScopes = ["read:courses", "read:enrollments", "read:certificates"];

export default function AdminApiKeysPage() {
  const resource = useApiResource<ApiKey[]>("/admin/api-keys/");
  const keys = listResults(resource.data ?? []);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>([]);
  const [editing, setEditing] = useState<ApiKey | null>(null);
  const [oneTimeKey, setOneTimeKey] = useState("");
  const [keyNotice, setKeyNotice] = useState("");
  const [pingKey, setPingKey] = useState("");
  const [pingResult, setPingResult] = useState<{ name: string; scopes: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function resetEditor() { setEditing(null); setName(""); setScopes([]); setError(""); }
  async function saveKey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice(""); setOneTimeKey(""); setKeyNotice("");
    try {
      if (editing) {
        await request<ApiKey>(`/admin/api-keys/${editing.id}/`, { method: "PATCH", body: { name: name.trim(), is_active: editing.is_active } });
        setNotice("API key name updated."); resetEditor();
      } else {
        const created = await request<CreatedKey>("/admin/api-keys/", { method: "POST", body: { name: name.trim(), scopes } });
        setOneTimeKey(created.key); setKeyNotice("Copy and store this API key now. The full value cannot be retrieved again."); setPingKey(created.key); setNotice("API key created."); resetEditor();
      }
      await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save API key."); }
    finally { setBusy(false); }
  }
  async function toggleActive(key: ApiKey) {
    setBusyId(key.id); setError(""); setNotice("");
    try { await request<ApiKey>(`/admin/api-keys/${key.id}/`, { method: "PATCH", body: { is_active: !key.is_active } }); setNotice(key.is_active ? "API key disabled." : "API key enabled."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update API key."); }
    finally { setBusyId(null); }
  }
  async function revoke(key: ApiKey) {
    if (!window.confirm(`Permanently revoke ${key.name} (${key.prefix}…)? Existing integrations using it will stop authenticating.`)) return;
    setBusyId(key.id); setError(""); setNotice("");
    try { await request<void>(`/admin/api-keys/${key.id}/`, { method: "DELETE" }); setNotice("API key permanently revoked."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to revoke API key."); }
    finally { setBusyId(null); }
  }
  async function ping(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setPingResult(null);
    try {
      const result = await request<{ name: string; scopes: string[] }>("/integrations/ping/", { authenticated: false, headers: { "X-API-Key": pingKey.trim() } });
      setPingResult(result);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "API key verification failed."); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Platform operations · integrations</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">API keys</h1><p className="mt-1 text-slate-600">Create narrowly scoped integration credentials, verify a key, disable temporarily, or revoke permanently.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {oneTimeKey && <section className="space-y-2 border border-amber-300 bg-amber-50 p-4"><h2 className="font-semibold text-amber-950">One-time API key</h2><p className="text-sm text-amber-900">{keyNotice}</p><code className="block overflow-x-auto bg-white p-3 text-xs text-slate-900">{oneTimeKey}</code><button type="button" onClick={() => { if (!navigator.clipboard?.writeText) { setError("Clipboard is unavailable; copy the key manually."); return; } void navigator.clipboard.writeText(oneTimeKey).then(() => setNotice("API key copied to clipboard.")).catch(() => setError("Clipboard access was denied; copy the key manually.")); }} className="border border-amber-700 px-3 py-1.5 text-xs font-semibold text-amber-900">Copy key</button><button type="button" onClick={() => setOneTimeKey("")} className="ml-2 px-3 py-1.5 text-xs">Hide key</button></section>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section className="space-y-3">{keys.map((key) => <article key={key.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{key.name}</h2><p className="font-mono text-xs text-slate-500">{key.prefix}… · {key.is_active ? "active" : "disabled"}</p></div><span className="text-xs text-slate-500">#{key.id}</span></div><p className="text-xs text-slate-600">Scopes: {key.scopes.length ? key.scopes.join(", ") : "none"} · Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleString() : "never"}</p><p className="text-xs text-slate-500">Created {new Date(key.created_at).toLocaleDateString()}</p><div className="flex gap-2"><button type="button" onClick={() => { setEditing(key); setName(key.name); setError(""); }} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Rename</button><button type="button" disabled={busyId === key.id} onClick={() => void toggleActive(key)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">{key.is_active ? "Disable" : "Enable"}</button><button type="button" disabled={busyId === key.id} onClick={() => void revoke(key)} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40">Revoke</button></div></article>)}{!resource.loading && !resource.error && keys.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No integration keys created.</p>}</section>
        <div className="space-y-5"><form onSubmit={saveKey} className="space-y-4 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold">{editing ? `Rename key #${editing.id}` : "Create API key"}</h2><label className="block text-xs font-medium text-slate-700">Name<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>{!editing && <fieldset className="space-y-2"><legend className="text-xs font-medium text-slate-700">Scopes (grant only required access)</legend>{allowedScopes.map((scope) => <label key={scope} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={scopes.includes(scope)} onChange={(event) => setScopes((current) => event.target.checked ? [...current, scope] : current.filter((value) => value !== scope))} />{scope}</label>)}</fieldset>}<div className="flex gap-2"><button disabled={busy} className="flex-1 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save name" : "Create key"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div></form>
          <form onSubmit={ping} className="space-y-3 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold">Verify an API key</h2><p className="text-xs text-slate-500">Sends the key in the X-API-Key header to the backend integration ping endpoint; key is not stored by this screen.</p><label className="block text-xs font-medium text-slate-700">API key<input required type="password" autoComplete="off" value={pingKey} onChange={(event) => setPingKey(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><button disabled={busy} className="bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Ping integration</button>{pingResult && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Verified {pingResult.name}. Scopes: {pingResult.scopes.join(", ") || "none"}</p>}</form></div>
      </div>
    </div>
  );
}
