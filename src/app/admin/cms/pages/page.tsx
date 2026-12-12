"use client";

import { FormEvent, useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type StaticPage = {
  id: number;
  slug: string;
  kind: "about" | "contact" | "terms" | "privacy" | "refund" | "other";
  title: string;
  body: string;
  version: number;
  is_published: boolean;
  updated_at: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  og_image: string | null;
  canonical_url: string;
  noindex: boolean;
  structured_data: Record<string, unknown>;
};
type PageForm = Omit<StaticPage, "id" | "version" | "updated_at" | "og_image" | "structured_data"> & { structured_data: string };
const empty: PageForm = { slug: "", kind: "other", title: "", body: "", is_published: false, seo_title: "", seo_description: "", seo_keywords: "", canonical_url: "", noindex: false, structured_data: "{}" };
const input = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

function formFrom(page: StaticPage): PageForm {
  return {
    slug: page.slug, kind: page.kind, title: page.title, body: page.body, is_published: page.is_published,
    seo_title: page.seo_title, seo_description: page.seo_description, seo_keywords: page.seo_keywords,
    canonical_url: page.canonical_url, noindex: page.noindex,
    structured_data: JSON.stringify(page.structured_data ?? {}, null, 2),
  };
}

export default function CmsPagesPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<StaticPage> | StaticPage[]>(`/admin/cms/pages/?page=${page}`);
  const records = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<PageForm>(empty);
  const [ogImage, setOgImage] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function reset() { setEditing(null); setForm(empty); setOgImage(null); if (fileRef.current) fileRef.current.value = ""; }
  async function edit(item: StaticPage) {
    setBusy(true); setError("");
    try {
      const detail = await request<StaticPage>(`/admin/cms/pages/${item.id}/`);
      setEditing(detail.id); setForm(formFrom(detail)); setOgImage(null); setNotice("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load page details."); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    try {
      const structured_data = JSON.parse(form.structured_data || "{}") as unknown;
      if (!structured_data || Array.isArray(structured_data) || typeof structured_data !== "object") throw new Error("Structured data must be a JSON object.");
      const payload = {
        ...form, slug: form.slug.trim(), title: form.title.trim(), structured_data,
        ...(form.slug.trim() ? {} : { slug: undefined }),
      };
      let body: FormData | typeof payload = payload;
      if (ogImage) {
        const data = new FormData();
        Object.entries(payload).forEach(([key, value]) => { if (value !== undefined) data.append(key, typeof value === "object" ? JSON.stringify(value) : String(value)); });
        data.append("og_image", ogImage);
        body = data;
      }
      await request(editing ? `/admin/cms/pages/${editing}/` : "/admin/cms/pages/", { method: editing ? "PATCH" : "POST", body });
      reset(); setNotice(editing ? "Page updated." : "Page created."); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save the page."); }
    finally { setBusy(false); }
  }
  async function remove(item: StaticPage) {
    if (!window.confirm(`Delete “${item.title}” (/${item.slug})? This can remove a public or legal page.`)) return;
    setBusy(true); setNotice(""); setError("");
    try { await request(`/admin/cms/pages/${item.id}/`, { method: "DELETE" }); if (editing === item.id) reset(); setNotice("Page deleted."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete the page."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Site content</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Static pages</h1><p className="mt-1 text-sm text-slate-600">Manage informational and legal page content, publication state, versioning, and search metadata.</p></header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(22rem,0.9fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-heading text-lg font-semibold text-slate-900">Site pages</h2><p className="mt-1 text-sm text-slate-500">Legal page versions increment when title or body content changes.</p></div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {records.map((item) => <article key={item.id} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{item.title}</h3><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs capitalize text-emerald-800">{item.kind}</span><span className={`rounded-full px-2.5 py-1 text-xs ${item.is_published ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-600"}`}>{item.is_published ? "Published" : "Draft"}</span></div><p className="mt-1 text-sm text-slate-500">/{item.slug} · version {item.version} · updated {new Date(item.updated_at).toLocaleDateString()}</p></div>
              <button type="button" disabled={busy} onClick={() => void edit(item)} aria-label={`Edit ${item.title}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50"><Pencil className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={() => void remove(item)} aria-label={`Delete ${item.title}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </article>)}
            {!resource.loading && !resource.error && records.length === 0 && <p className="p-6 text-sm text-slate-500">No static pages have been created.</p>}
          </div>
          {pageInfo && <nav aria-label="Page pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((v) => Math.max(1, v - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} pages</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((v) => v + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button></nav>}
        </section>
        <form onSubmit={save} className="space-y-3 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit page" : "Create page"}</h2><p className="text-sm text-slate-500">HTML is sanitized on save; slug is generated from title if blank.</p></div>{editing && <button type="button" onClick={reset} aria-label="Cancel edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}</div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Title<input required maxLength={200} value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} className={input} /></label><label className="block text-sm font-medium text-slate-700">URL slug (optional)<input maxLength={100} value={form.slug} onChange={(e) => setForm((v) => ({ ...v, slug: e.target.value }))} className={input} /></label></div>
          <label className="block text-sm font-medium text-slate-700">Page type<select value={form.kind} onChange={(e) => setForm((v) => ({ ...v, kind: e.target.value as PageForm["kind"] }))} className={input}><option value="about">About</option><option value="contact">Contact</option><option value="terms">Terms</option><option value="privacy">Privacy</option><option value="refund">Refund</option><option value="other">Other</option></select></label>
          <label className="block text-sm font-medium text-slate-700">Page body (HTML supported)<textarea required rows={8} value={form.body} onChange={(e) => setForm((v) => ({ ...v, body: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 p-3 font-mono text-xs focus:border-emerald-600 focus:outline-none" /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">SEO title<input maxLength={70} value={form.seo_title} onChange={(e) => setForm((v) => ({ ...v, seo_title: e.target.value }))} className={input} /></label><label className="block text-sm font-medium text-slate-700">SEO keywords<input maxLength={200} value={form.seo_keywords} onChange={(e) => setForm((v) => ({ ...v, seo_keywords: e.target.value }))} className={input} /></label></div>
          <label className="block text-sm font-medium text-slate-700">SEO description<textarea maxLength={170} rows={2} value={form.seo_description} onChange={(e) => setForm((v) => ({ ...v, seo_description: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 p-2 text-sm focus:border-emerald-600 focus:outline-none" /></label>
          <label className="block text-sm font-medium text-slate-700">Canonical URL<input type="url" value={form.canonical_url} onChange={(e) => setForm((v) => ({ ...v, canonical_url: e.target.value }))} className={input} /></label>
          <label className="block text-sm font-medium text-slate-700">Structured data (JSON object)<textarea spellCheck={false} rows={3} value={form.structured_data} onChange={(e) => setForm((v) => ({ ...v, structured_data: e.target.value }))} className="mt-1 w-full rounded-md border border-slate-200 p-2 font-mono text-xs focus:border-emerald-600 focus:outline-none" /></label>
          <label className="block text-sm font-medium text-slate-700">Open Graph image (optional)<input ref={fileRef} type="file" accept="image/*" onChange={(e) => setOgImage(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" /></label>
          <div className="flex flex-wrap gap-5"><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm((v) => ({ ...v, is_published: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Publish page</label><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.noindex} onChange={(e) => setForm((v) => ({ ...v, noindex: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Noindex</label></div>
          <button type="submit" disabled={busy || resource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="mr-2 inline h-4 w-4" />{busy ? "Saving..." : editing ? "Save page" : "Create page"}</button>
        </form>
      </div>
    </div>
  );
}
