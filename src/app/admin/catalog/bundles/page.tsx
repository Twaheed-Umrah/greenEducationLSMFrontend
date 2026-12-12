"use client";

import { useState } from "react";
import { Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Bundle = {
  id: number;
  title: string;
  slug: string;
  kind: "bundle" | "path";
  description: string;
  price: string;
  is_active: boolean;
  courses: number[];
};
type CourseOption = { id: number; title: string; slug: string; status: string };
type BundleForm = Omit<Bundle, "id" | "courses">;
const emptyForm: BundleForm = { title: "", slug: "", kind: "bundle", description: "", price: "", is_active: true };

export default function AdminBundlesPage() {
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Bundle | null>(null);
  const [courseIds, setCourseIds] = useState<number[]>([]);
  const [courseSearch, setCourseSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<Bundle> | Bundle[]>(`/admin/bundles/?page=${page}`);
  const bundles = listResults(resource.data ?? []);
  const courseResource = useApiResource<Page<CourseOption> | CourseOption[]>(
    `/admin/courses/?status=published&search=${encodeURIComponent(courseSearch)}`,
  );
  const courses = listResults(courseResource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  function edit(bundle: Bundle) {
    setEditing(bundle);
    setForm({ title: bundle.title, slug: bundle.slug, kind: bundle.kind, description: bundle.description, price: bundle.price, is_active: bundle.is_active });
    setCourseIds(bundle.courses);
    setError("");
    setNotice("");
  }

  function clearForm() {
    setEditing(null);
    setForm(emptyForm);
    setCourseIds([]);
  }

  function toggleCourse(id: number) {
    setCourseIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseIds.length) {
      setError("Select at least one published course.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const body = {
        title: form.title.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        kind: form.kind,
        description: form.description.trim(),
        price: form.price,
        is_active: form.is_active,
        course_ids: courseIds,
      };
      await request<Bundle>(editing ? `/admin/bundles/${editing.id}/` : "/admin/bundles/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      setNotice(editing ? "Bundle updated." : "Bundle created.");
      clearForm();
      if (!editing && page !== 1) setPage(1);
      else await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this bundle.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(bundle: Bundle) {
    if (!window.confirm(`Delete "${bundle.title}"? Existing order snapshots are retained.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/admin/bundles/${bundle.id}/`, { method: "DELETE" });
      setNotice("Bundle deleted.");
      if (editing?.id === bundle.id) clearForm();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this bundle.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Catalog administration</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Bundles and learning paths</h1><p className="mt-1 text-slate-600">Bundle published courses into a package or an ordered learning path.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={save} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-2">
        <h2 className="font-heading text-lg font-bold text-slate-900 md:col-span-2">{editing ? "Edit bundle" : "Create bundle"}</h2>
        <label className="text-sm font-medium text-slate-700">Title<input required maxLength={200} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Slug (optional)<input maxLength={220} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Type<select value={form.kind} onChange={(event) => setForm((current) => ({ ...current, kind: event.target.value as Bundle["kind"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="bundle">Bundle</option><option value="path">Learning path</option></select></label>
        <label className="text-sm font-medium text-slate-700">Price<input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} />Active on the public site</label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2">Description<textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <div className="space-y-3 md:col-span-2">
          <label className="block text-sm font-medium text-slate-700">Find published courses<input value={courseSearch} onChange={(event) => setCourseSearch(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" placeholder="Search course title..." /></label>
          <RequestNotice loading={courseResource.loading} error={courseResource.error} />
          <div className="max-h-48 space-y-1 overflow-auto border border-slate-200 p-2">{courses.map((course) => <label key={course.id} className="flex items-center gap-2 p-2 text-sm text-slate-700 hover:bg-emerald-50"><input type="checkbox" checked={courseIds.includes(course.id)} onChange={() => toggleCourse(course.id)} />{course.title} <span className="text-xs text-slate-400">#{course.id}</span></label>)}</div>
          <p className="text-xs text-slate-500">Selected course IDs: {courseIds.length ? courseIds.join(", ") : "none"}. The server accepts published courses only and enforces unique course selection.</p>
        </div>
        <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><PlusCircle className="h-4 w-4" />{busy ? "Saving..." : editing ? "Save bundle" : "Create bundle"}</button>{editing && <button type="button" onClick={clearForm} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm"><X className="h-4 w-4" />Cancel</button>}</div>
      </form>
      <section className="space-y-3">{bundles.map((bundle) => <article key={bundle.id} className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white p-4"><div><p className="font-semibold text-slate-900">{bundle.title} <span className="ml-2 text-xs font-normal capitalize text-emerald-700">{bundle.kind}</span></p><p className="mt-1 text-sm text-slate-600">{bundle.price} · {bundle.courses.length} courses · {bundle.is_active ? "active" : "inactive"}</p><p className="text-xs text-slate-400">/{bundle.slug}</p></div><div className="flex gap-2"><button type="button" onClick={() => edit(bundle)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Pencil className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busy} onClick={() => void remove(bundle)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Delete</button></div></article>)}</section>
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
