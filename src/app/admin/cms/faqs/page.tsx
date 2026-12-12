"use client";

import { FormEvent, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type FAQ = { id: number; category: string; question: string; answer: string; position: number; is_active: boolean };
type FAQForm = Omit<FAQ, "id">;
const empty: FAQForm = { category: "", question: "", answer: "", position: 0, is_active: true };
const input = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

export default function CmsFAQsPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<FAQ> | FAQ[]>(`/admin/cms/faqs/?page=${page}`);
  const faqs = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<FAQForm>(empty);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function reset() { setEditing(null); setForm(empty); }
  async function edit(faq: FAQ) {
    setBusy(true); setError("");
    try {
      const detail = await request<FAQ>(`/admin/cms/faqs/${faq.id}/`);
      setEditing(detail.id); setForm({ category: detail.category, question: detail.question, answer: detail.answer, position: detail.position, is_active: detail.is_active }); setNotice("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load FAQ details."); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try {
      await request(editing ? `/admin/cms/faqs/${editing}/` : "/admin/cms/faqs/", { method: editing ? "PATCH" : "POST", body: { ...form, category: form.category.trim(), question: form.question.trim() } });
      reset(); setNotice(editing ? "FAQ updated." : "FAQ created."); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save the FAQ."); }
    finally { setBusy(false); }
  }
  async function remove(faq: FAQ) {
    if (!window.confirm(`Delete “${faq.question}”?`)) return;
    setBusy(true); setNotice(""); setError("");
    try { await request(`/admin/cms/faqs/${faq.id}/`, { method: "DELETE" }); if (editing === faq.id) reset(); setNotice("FAQ deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete the FAQ."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Help</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Frequently asked questions</h1><p className="mt-1 text-sm text-slate-600">Organize public questions by topic, answer with sanitized HTML, and control display order.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-heading text-lg font-semibold text-slate-900">Published questions</h2></div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {faqs.map((faq) => <article key={faq.id} className="p-4">
              <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{faq.question}</h3>{faq.category && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">{faq.category}</span>}</div><p className="mt-2 line-clamp-3 text-sm text-slate-600">{faq.answer.replace(/<[^>]*>/g, " ")}</p><p className="mt-1 text-xs text-slate-500">Position {faq.position} · {faq.is_active ? "Visible" : "Hidden"}</p></div><button type="button" disabled={busy} onClick={() => void edit(faq)} aria-label={`Edit ${faq.question}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50"><Pencil className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={() => void remove(faq)} aria-label={`Delete ${faq.question}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button></div>
            </article>)}
            {!resource.loading && !resource.error && faqs.length === 0 && <p className="p-6 text-sm text-slate-500">No FAQs have been added.</p>}
          </div>
          {pageInfo && <nav aria-label="FAQ pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} FAQs</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
        </section>
        <form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit FAQ" : "Add FAQ"}</h2><p className="text-sm text-slate-500">Answers are sanitized by the backend.</p></div>{editing && <button type="button" onClick={reset} aria-label="Cancel edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}</div>
          <label className="block text-sm font-medium text-slate-700">Category<input maxLength={60} placeholder="Billing, courses, account..." value={form.category} onChange={(e) => setForm((v) => ({ ...v, category: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Question<input required maxLength={300} value={form.question} onChange={(e) => setForm((v) => ({ ...v, question: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Answer (HTML supported)<textarea required rows={7} value={form.answer} onChange={(e) => setForm((v) => ({ ...v, answer: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 p-3 font-mono text-xs focus:border-emerald-600 focus:outline-none" /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Display position<input type="number" min={0} value={form.position} onChange={(e) => setForm((v) => ({ ...v, position: Number(e.target.value) }))} className={input} /></label><label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((v) => ({ ...v, is_active: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Visible on site</label></div>
          <button type="submit" disabled={busy || resource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="mr-2 inline h-4 w-4" />{busy ? "Saving..." : editing ? "Save FAQ" : "Add FAQ"}</button>
        </form>
      </div>
    </div>
  );
}
