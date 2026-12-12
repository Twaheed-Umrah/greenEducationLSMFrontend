"use client";

import { FormEvent, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type FeaturedSection = {
  id: number;
  title: string;
  kind: "courses" | "collection" | "categories";
  collection: "" | "featured" | "trending" | "new" | "top-rated";
  courses: number[];
  categories: number[];
  position: number;
  is_active: boolean;
};

type FormState = Omit<FeaturedSection, "id" | "courses" | "categories"> & {
  courses: string;
  categories: string;
};

const empty: FormState = { title: "", kind: "courses", collection: "", courses: "", categories: "", position: 0, is_active: true };
const inputClass = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";

function parseIds(value: string) {
  if (!value.trim()) return [];
  const ids = value.split(",").map((part) => Number(part.trim()));
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) throw new Error("Enter comma-separated positive numeric IDs.");
  return [...new Set(ids)];
}

export default function FeaturedSectionsPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<FeaturedSection> | FeaturedSection[]>(`/admin/cms/sections/?page=${page}`);
  const sections = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function reset() {
    setEditing(null);
    setForm(empty);
  }

  async function edit(section: FeaturedSection) {
    setBusy(true);
    setError("");
    try {
      const detail = await request<FeaturedSection>(`/admin/cms/sections/${section.id}/`);
      setEditing(detail.id);
      setForm({
        title: detail.title, kind: detail.kind, collection: detail.collection,
        courses: detail.courses.join(", "), categories: detail.categories.join(", "),
        position: detail.position, is_active: detail.is_active,
      });
      setNotice("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load section details.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const payload = {
        title: form.title.trim(),
        kind: form.kind,
        collection: form.kind === "collection" ? form.collection : "",
        courses: form.kind === "courses" ? parseIds(form.courses) : [],
        categories: form.kind === "categories" ? parseIds(form.categories) : [],
        position: form.position,
        is_active: form.is_active,
      };
      await request(editing ? `/admin/cms/sections/${editing}/` : "/admin/cms/sections/", {
        method: editing ? "PATCH" : "POST",
        body: payload,
      });
      reset();
      setNotice(editing ? "Featured section updated." : "Featured section created.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the featured section.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(section: FeaturedSection) {
    if (!window.confirm(`Delete the “${section.title}” homepage section?`)) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await request(`/admin/cms/sections/${section.id}/`, { method: "DELETE" });
      if (editing === section.id) reset();
      setNotice("Featured section deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete the featured section.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Homepage</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Featured sections</h1>
        <p className="mt-1 text-sm text-slate-600">Curate hand-picked courses, dynamic collections, or category blocks in homepage order.</p>
      </header>
      {notice && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <section className="rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-heading text-lg font-semibold text-slate-900">Homepage order</h2>
            <p className="mt-1 text-sm text-slate-500">Only published courses can be featured. The backend validates IDs and collection rules.</p>
          </div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {sections.map((section) => (
              <article key={section.id} className="flex items-center gap-3 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-800">{section.position}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold text-slate-900">{section.title}</h3>
                  <p className="text-xs capitalize text-slate-500">{section.kind}{section.kind === "collection" ? ` · ${section.collection}` : ""} · {section.is_active ? "Active" : "Inactive"}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => void edit(section)} aria-label={`Edit ${section.title}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
                <button type="button" disabled={busy} onClick={() => void remove(section)} aria-label={`Delete ${section.title}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
              </article>
            ))}
            {!resource.loading && !resource.error && sections.length === 0 && <p className="p-6 text-sm text-slate-500">No featured sections are configured.</p>}
          </div>
          {pageInfo && (
            <nav aria-label="Featured section pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
              <button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button>
              <span className="text-sm text-slate-500">{pageInfo.count} sections</span>
              <button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button>
            </nav>
          )}
        </section>

        <form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit section" : "Create section"}</h2><p className="text-sm text-slate-500">Comma-separated database IDs are accepted for hand-picked items.</p></div>
            {editing && <button type="button" onClick={reset} aria-label="Cancel section edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}
          </div>
          <label className="block text-sm font-medium text-slate-700">Section title<input required maxLength={120} value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} className={inputClass} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Content type<select value={form.kind} onChange={(e) => setForm((v) => ({ ...v, kind: e.target.value as FormState["kind"] }))} className={inputClass}><option value="courses">Hand-picked courses</option><option value="collection">Dynamic collection</option><option value="categories">Categories</option></select></label>
            <label className="block text-sm font-medium text-slate-700">Position<input type="number" min={0} value={form.position} onChange={(e) => setForm((v) => ({ ...v, position: Number(e.target.value) }))} className={inputClass} /></label>
          </div>
          {form.kind === "collection" && <label className="block text-sm font-medium text-slate-700">Collection<select required value={form.collection} onChange={(e) => setForm((v) => ({ ...v, collection: e.target.value as FormState["collection"] }))} className={inputClass}><option value="">Choose collection</option><option value="featured">Featured</option><option value="trending">Trending</option><option value="new">New</option><option value="top-rated">Top rated</option></select></label>}
          {form.kind === "courses" && <label className="block text-sm font-medium text-slate-700">Course IDs<input placeholder="12, 24, 31" value={form.courses} onChange={(e) => setForm((v) => ({ ...v, courses: e.target.value }))} className={inputClass} /><span className="mt-1 block text-xs text-slate-500">Use published course IDs, in display order.</span></label>}
          {form.kind === "categories" && <label className="block text-sm font-medium text-slate-700">Category IDs<input placeholder="2, 6, 9" value={form.categories} onChange={(e) => setForm((v) => ({ ...v, categories: e.target.value }))} className={inputClass} /></label>}
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((v) => ({ ...v, is_active: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Visible on homepage</label>
          <button type="submit" disabled={busy || resource.loading} className="w-full rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="mr-2 inline h-4 w-4" />{busy ? "Saving..." : editing ? "Save section" : "Create section"}</button>
        </form>
      </div>
    </div>
  );
}
