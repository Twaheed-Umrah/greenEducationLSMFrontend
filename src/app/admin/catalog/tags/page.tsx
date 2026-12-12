"use client";

import { useState } from "react";
import { PlusCircle, Search, Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Tag = { id: number; name: string; slug: string };

export default function AdminTagsPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<Tag> | Tag[]>(`/admin/tags/?search=${encodeURIComponent(query)}&page=${page}`);
  const tags = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  async function createTag(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Tag>("/admin/tags/", { method: "POST", body: { name: name.trim(), ...(slug.trim() ? { slug: slug.trim() } : {}) } });
      setName("");
      setSlug("");
      setNotice("Tag created.");
      if (page !== 1) setPage(1);
      else await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create this tag.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteTag(tag: Tag) {
    if (!window.confirm(`Delete tag "${tag.name}"? It will be removed from all courses.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/admin/tags/${tag.id}/`, { method: "DELETE" });
      setNotice("Tag deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this tag.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Catalog administration</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course tags</h1><p className="mt-1 text-slate-600">Create and remove reusable tags used to classify courses.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="h-10 w-full border border-slate-200 bg-white pl-9 pr-3 text-sm" placeholder="Search tags" /></label>
      <form onSubmit={createTag} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <label className="text-sm font-medium text-slate-700">Tag name<input required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Slug (optional)<input maxLength={60} value={slug} onChange={(event) => setSlug(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50"><PlusCircle className="h-4 w-4" />{busy ? "Saving..." : "Create tag"}</button>
      </form>
      <section className="overflow-hidden border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-3 font-medium">Tag</th><th className="px-5 py-3 font-medium">Slug</th><th className="px-5 py-3 text-right font-medium">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{tags.map((tag) => <tr key={tag.id}><td className="px-5 py-3 font-semibold text-slate-800">{tag.name}</td><td className="px-5 py-3 text-slate-600">{tag.slug}</td><td className="px-5 py-3 text-right"><button type="button" disabled={busy} onClick={() => void deleteTag(tag)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Delete</button></td></tr>)}</tbody></table>
        {!resource.loading && !resource.error && tags.length === 0 && <p className="p-5 text-sm text-slate-500">No course tags are configured.</p>}
      </section>
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
