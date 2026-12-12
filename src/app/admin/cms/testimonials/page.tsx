"use client";

import { FormEvent, useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Testimonial = { id: number; name: string; designation: string; quote: string; avatar: string | null; rating: number | null; position: number; is_active: boolean };
type TestimonialForm = Omit<Testimonial, "id" | "avatar" | "rating"> & { rating: string };
const empty: TestimonialForm = { name: "", designation: "", quote: "", rating: "", position: 0, is_active: true };
const input = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

export default function TestimonialsPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<Testimonial> | Testimonial[]>(`/admin/cms/testimonials/?page=${page}`);
  const testimonials = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<TestimonialForm>(empty);
  const [avatar, setAvatar] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function reset() {
    setEditing(null); setForm(empty); setAvatar(null);
    if (fileRef.current) fileRef.current.value = "";
  }
  async function edit(item: Testimonial) {
    setBusy(true); setError("");
    try {
      const detail = await request<Testimonial>(`/admin/cms/testimonials/${item.id}/`);
      setEditing(detail.id);
      setForm({ name: detail.name, designation: detail.designation, quote: detail.quote, rating: detail.rating === null ? "" : String(detail.rating), position: detail.position, is_active: detail.is_active });
      setAvatar(null); setNotice("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load testimonial details."); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try {
      const payload = { ...form, name: form.name.trim(), rating: form.rating ? Number(form.rating) : null };
      let body: FormData | typeof payload = payload;
      if (avatar) { const data = new FormData(); Object.entries(payload).forEach(([key, value]) => { if (value !== null) data.append(key, String(value)); }); data.append("avatar", avatar); body = data; }
      await request(editing ? `/admin/cms/testimonials/${editing}/` : "/admin/cms/testimonials/", { method: editing ? "PATCH" : "POST", body });
      reset(); setNotice(editing ? "Testimonial updated." : "Testimonial created."); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save the testimonial."); }
    finally { setBusy(false); }
  }
  async function remove(item: Testimonial) {
    if (!window.confirm(`Delete the testimonial from ${item.name}?`)) return;
    setBusy(true); setNotice(""); setError("");
    try { await request(`/admin/cms/testimonials/${item.id}/`, { method: "DELETE" }); if (editing === item.id) reset(); setNotice("Testimonial deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete the testimonial."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Homepage</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Testimonials</h1><p className="mt-1 text-sm text-slate-600">Manage approved learner feedback displayed on public pages.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-heading text-lg font-semibold text-slate-900">Learner stories</h2></div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {testimonials.map((item) => <article key={item.id} className="flex items-start gap-3 p-4">
              <BackendImage src={item.avatar} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{item.name}</h3><span className={`rounded-full px-2 py-0.5 text-xs ${item.is_active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{item.is_active ? "Published" : "Hidden"}</span></div><p className="text-xs text-slate-500">{item.designation || "Learner"}{item.rating ? ` · ${item.rating}/5` : ""}</p><p className="mt-2 line-clamp-3 text-sm text-slate-700">{item.quote}</p></div>
              <div className="flex shrink-0 gap-2"><button type="button" disabled={busy} onClick={() => void edit(item)} aria-label={`Edit ${item.name}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50"><Pencil className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={() => void remove(item)} aria-label={`Delete ${item.name}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div>
            </article>)}
            {!resource.loading && !resource.error && testimonials.length === 0 && <p className="p-6 text-sm text-slate-500">No testimonials have been added.</p>}
          </div>
          {pageInfo && <nav aria-label="Testimonial pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} testimonials</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
        </section>
        <form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit testimonial" : "Add testimonial"}</h2><p className="text-sm text-slate-500">Rating is optional and must be 1–5.</p></div>{editing && <button type="button" onClick={reset} aria-label="Cancel edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-sm font-medium text-slate-700">Learner name<input required maxLength={100} value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Designation<input maxLength={100} value={form.designation} onChange={(e) => setForm((v) => ({ ...v, designation: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Quote<textarea required maxLength={600} rows={4} value={form.quote} onChange={(e) => setForm((v) => ({ ...v, quote: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 p-3 text-sm focus:border-emerald-600 focus:outline-none" /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Rating<input type="number" min={1} max={5} value={form.rating} onChange={(e) => setForm((v) => ({ ...v, rating: e.target.value }))} className={input} /></label><label className="block text-sm font-medium text-slate-700">Display position<input type="number" min={0} value={form.position} onChange={(e) => setForm((v) => ({ ...v, position: Number(e.target.value) }))} className={input} /></label></div>
          <label className="block text-sm font-medium text-slate-700">Avatar (optional, max 5 MB)<input ref={fileRef} type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" /></label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((v) => ({ ...v, is_active: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Publish testimonial</label>
          <button type="submit" disabled={busy || resource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="mr-2 inline h-4 w-4" />{busy ? "Saving..." : editing ? "Save testimonial" : "Add testimonial"}</button>
        </form>
      </div>
    </div>
  );
}
