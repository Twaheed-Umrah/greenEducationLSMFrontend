"use client";

import { useState } from "react";
import { Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Category = {
  id: number;
  name: string;
  slug: string;
  icon: string;
  description: string;
  parent: number | null;
  position: number;
  is_active: boolean;
};

const emptyForm = { name: "", slug: "", icon: "", description: "", parent: "", position: "0", is_active: true };

export default function AdminCategoriesPage() {
  const resource = useApiResource<Page<Category> | Category[]>("/admin/categories/");
  const categories = listResults(resource.data ?? []);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function edit(category: Category) {
    setEditing(category);
    setForm({ name: category.name, slug: category.slug, icon: category.icon, description: category.description, parent: category.parent ? String(category.parent) : "", position: String(category.position), is_active: category.is_active });
    setError("");
    setNotice("");
  }

  function clearForm() {
    setEditing(null);
    setForm(emptyForm);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const body = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      icon: form.icon.trim(),
      description: form.description.trim(),
      parent: form.parent ? Number(form.parent) : null,
      position: Number(form.position),
      is_active: form.is_active,
    };
    try {
      await request<Category>(editing ? `/admin/categories/${editing.id}/` : "/admin/categories/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      setNotice(editing ? "Category updated." : "Category created.");
      clearForm();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this category.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(category: Category) {
    if (!window.confirm(`Delete category "${category.name}"? Categories with courses or subcategories cannot be deleted.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/admin/categories/${category.id}/`, { method: "DELETE" });
      setNotice("Category deleted.");
      if (editing?.id === category.id) clearForm();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this category.");
    } finally {
      setBusy(false);
    }
  }

  const descendantIds = new Set<number>();
  if (editing) {
    let previousSize = -1;
    descendantIds.add(editing.id);
    while (previousSize !== descendantIds.size) {
      previousSize = descendantIds.size;
      categories.forEach((category) => {
        if (category.parent && descendantIds.has(category.parent)) descendantIds.add(category.id);
      });
    }
  }
  const parentOptions = categories.filter((category) => !category.parent && !descendantIds.has(category.id));

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Catalog administration</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course categories</h1><p className="mt-1 text-slate-600">Organize the public course catalogue into a two-level category tree.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={save} className="grid gap-4 border border-slate-200 bg-white p-5 md:grid-cols-2">
        <h2 className="font-heading text-lg font-bold text-slate-900 md:col-span-2">{editing ? "Edit category" : "Create category"}</h2>
        <label className="text-sm font-medium text-slate-700">Name<input required maxLength={100} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Slug (optional)<input maxLength={120} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" placeholder="Generated from the name when empty" /></label>
        <label className="text-sm font-medium text-slate-700">Parent category<select value={form.parent} onChange={(event) => setForm((current) => ({ ...current, parent: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">Top-level category</option>{parentOptions.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Icon key<input maxLength={60} value={form.icon} onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="text-sm font-medium text-slate-700">Position<input type="number" min="0" value={form.position} onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} />Active in the catalogue</label>
        <label className="text-sm font-medium text-slate-700 md:col-span-2">Description<textarea maxLength={300} rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><PlusCircle className="h-4 w-4" />{busy ? "Saving..." : editing ? "Save category" : "Create category"}</button>{editing && <button type="button" onClick={clearForm} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm"><X className="h-4 w-4" />Cancel</button>}</div>
      </form>
      <section className="space-y-3">{categories.map((category) => <article key={category.id} className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 bg-white p-4"><div><p className="font-semibold text-slate-900">{category.parent ? "Subcategory: " : ""}{category.name} <span className="ml-2 text-xs font-normal text-slate-400">/{category.slug}</span></p><p className="mt-1 text-xs text-slate-500">{category.description || "No description"} · position {category.position} · {category.is_active ? "active" : "inactive"}</p></div><div className="flex gap-2"><button type="button" onClick={() => edit(category)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Pencil className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busy} onClick={() => void remove(category)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Delete</button></div></article>)}</section>
    </div>
  );
}
