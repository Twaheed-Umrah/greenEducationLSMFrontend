"use client";

import { FormEvent, useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Partner = { id: number; name: string; logo: string; website: string; position: number; is_active: boolean };
type PartnerForm = Omit<Partner, "id" | "logo">;
const empty: PartnerForm = { name: "", website: "", position: 0, is_active: true };
const input = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

export default function PartnersPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<Partner> | Partner[]>(`/admin/cms/partners/?page=${page}`);
  const partners = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<PartnerForm>(empty);
  const [logo, setLogo] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function reset() { setEditing(null); setForm(empty); setLogo(null); if (fileRef.current) fileRef.current.value = ""; }
  async function edit(item: Partner) {
    setBusy(true); setError("");
    try {
      const detail = await request<Partner>(`/admin/cms/partners/${item.id}/`);
      setEditing(detail.id); setForm({ name: detail.name, website: detail.website, position: detail.position, is_active: detail.is_active }); setLogo(null); setNotice("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load partner details."); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && !logo) { setError("Choose a logo before creating a partner."); return; }
    setBusy(true); setNotice(""); setError("");
    try {
      const payload = { ...form, name: form.name.trim() };
      let body: FormData | typeof payload = payload;
      if (logo) { const data = new FormData(); Object.entries(payload).forEach(([key, value]) => data.append(key, String(value))); data.append("logo", logo); body = data; }
      await request(editing ? `/admin/cms/partners/${editing}/` : "/admin/cms/partners/", { method: editing ? "PATCH" : "POST", body });
      reset(); setNotice(editing ? "Partner updated." : "Partner created."); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save the partner."); }
    finally { setBusy(false); }
  }
  async function remove(item: Partner) {
    if (!window.confirm(`Delete ${item.name} from partners?`)) return;
    setBusy(true); setNotice(""); setError("");
    try { await request(`/admin/cms/partners/${item.id}/`, { method: "DELETE" }); if (editing === item.id) reset(); setNotice("Partner deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete the partner."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Homepage</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Partners</h1><p className="mt-1 text-sm text-slate-600">Manage partner logos, safe HTTPS links, order, and visibility.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-heading text-lg font-semibold text-slate-900">Partner directory</h2></div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {partners.map((item) => <article key={item.id} className="flex items-center gap-4 p-4">
              <BackendImage src={item.logo} alt={item.name} className="h-14 w-24 rounded-md border border-slate-100 object-contain p-2" />
              <div className="min-w-0 flex-1"><h3 className="font-semibold text-slate-900">{item.name}</h3><p className="truncate text-sm text-slate-500">{item.website || "No website"} · position {item.position} · {item.is_active ? "Visible" : "Hidden"}</p></div>
              <button type="button" disabled={busy} onClick={() => void edit(item)} aria-label={`Edit ${item.name}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50"><Pencil className="h-4 w-4" /></button>
              <button type="button" disabled={busy} onClick={() => void remove(item)} aria-label={`Delete ${item.name}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </article>)}
            {!resource.loading && !resource.error && partners.length === 0 && <p className="p-6 text-sm text-slate-500">No partners are configured.</p>}
          </div>
          {pageInfo && <nav aria-label="Partner pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} partners</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
        </section>
        <form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit partner" : "Add partner"}</h2><p className="text-sm text-slate-500">Logo upload is limited to 5 MB.</p></div>{editing && <button type="button" onClick={reset} aria-label="Cancel edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-sm font-medium text-slate-700">Partner name<input required maxLength={100} value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Website (HTTPS)<input type="url" placeholder="https://example.com" value={form.website} onChange={(e) => setForm((v) => ({ ...v, website: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Display position<input type="number" min={0} value={form.position} onChange={(e) => setForm((v) => ({ ...v, position: Number(e.target.value) }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Logo {editing ? "(leave blank to keep current)" : ""}<input ref={fileRef} type="file" accept="image/*" required={!editing} onChange={(e) => setLogo(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" /></label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((v) => ({ ...v, is_active: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Show on site</label>
          <button type="submit" disabled={busy || resource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="mr-2 inline h-4 w-4" />{busy ? "Saving..." : editing ? "Save partner" : "Add partner"}</button>
        </form>
      </div>
    </div>
  );
}
