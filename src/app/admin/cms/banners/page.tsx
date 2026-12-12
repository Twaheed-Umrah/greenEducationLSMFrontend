"use client";

import { FormEvent, useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Banner = {
  id: number;
  title: string;
  subtitle: string;
  image: string;
  mobile_image: string | null;
  link_url: string;
  cta_label: string;
  placement: "hero" | "strip" | "sidebar";
  position: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
};

type BannerForm = Omit<Banner, "id" | "image" | "mobile_image" | "starts_at" | "ends_at"> & {
  starts_at: string;
  ends_at: string;
};

const empty: BannerForm = {
  title: "", subtitle: "", link_url: "", cta_label: "", placement: "hero",
  position: 0, starts_at: "", ends_at: "", is_active: true,
};

function localDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function CmsBannersPage() {
  const [page, setPage] = useState(1);
  const resource = useApiResource<Page<Banner> | Banner[]>(`/admin/cms/banners/?page=${page}`);
  const banners = listResults(resource.data ?? []);
  const pageInfo = Array.isArray(resource.data) ? null : resource.data;
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState<BannerForm>(empty);
  const [desktopImage, setDesktopImage] = useState<File | null>(null);
  const [mobileImage, setMobileImage] = useState<File | null>(null);
  const desktopRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function reset() {
    setEditing(null);
    setForm(empty);
    setDesktopImage(null);
    setMobileImage(null);
    if (desktopRef.current) desktopRef.current.value = "";
    if (mobileRef.current) mobileRef.current.value = "";
  }

  async function edit(banner: Banner) {
    setBusy(true);
    setError("");
    try {
      const detail = await request<Banner>(`/admin/cms/banners/${banner.id}/`);
      setEditing(detail.id);
      setForm({
        title: detail.title, subtitle: detail.subtitle, link_url: detail.link_url, cta_label: detail.cta_label,
        placement: detail.placement, position: detail.position, starts_at: localDateTime(detail.starts_at),
        ends_at: localDateTime(detail.ends_at), is_active: detail.is_active,
      });
      setDesktopImage(null);
      setMobileImage(null);
      setMessage("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load banner details.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && !desktopImage) {
      setError("Choose a desktop image before creating a banner.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      };
      let body: FormData | typeof payload = payload;
      if (desktopImage || mobileImage) {
        const multipart = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null) multipart.append(key, String(value));
        });
        if (desktopImage) multipart.append("image", desktopImage);
        if (mobileImage) multipart.append("mobile_image", mobileImage);
        body = multipart;
      }
      await request(editing ? `/admin/cms/banners/${editing}/` : "/admin/cms/banners/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      reset();
      setMessage(editing ? "Banner updated." : "Banner created.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save the banner.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(banner: Banner) {
    if (!window.confirm(`Delete the “${banner.title}” banner?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`/admin/cms/banners/${banner.id}/`, { method: "DELETE" });
      if (editing === banner.id) reset();
      setMessage("Banner deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete the banner.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-1 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-none";
  const labelClass = "block text-sm font-medium text-slate-700";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Content studio / Homepage</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Homepage banners</h1>
        <p className="mt-1 text-sm text-slate-600">Control hero, strip, and sidebar campaigns, scheduling, links, and responsive images.</p>
      </header>
      {message && <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <section className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-heading text-lg font-semibold text-slate-900">Published banners</h2>
            <p className="mt-1 text-sm text-slate-500">The API applies the active window and placement on public homepage responses.</p>
          </div>
          <RequestNotice loading={resource.loading} error={resource.error} />
          <div className="divide-y divide-slate-100">
            {banners.map((banner) => (
              <article key={banner.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <BackendImage src={banner.image} alt="" className="h-20 w-full rounded-lg object-cover sm:w-32" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{banner.title}</h3>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">{banner.placement}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${banner.is_active ? "bg-green-50 text-green-800" : "bg-slate-100 text-slate-600"}`}>{banner.is_active ? "Active" : "Inactive"}</span>
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-600">{banner.subtitle || banner.link_url || "No subtitle or destination"}</p>
                  <p className="mt-1 text-xs text-slate-500">Position {banner.position}{banner.starts_at ? ` · from ${new Date(banner.starts_at).toLocaleString()}` : ""}{banner.ends_at ? ` · until ${new Date(banner.ends_at).toLocaleString()}` : ""}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" disabled={busy} onClick={() => void edit(banner)} aria-label={`Edit ${banner.title}`} className="rounded-md border border-emerald-200 p-2 text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"><Pencil className="h-4 w-4" /></button>
                  <button type="button" disabled={busy} onClick={() => void remove(banner)} aria-label={`Delete ${banner.title}`} className="rounded-md border border-rose-200 p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            ))}
            {!resource.loading && !resource.error && banners.length === 0 && <p className="p-6 text-sm text-slate-500">No homepage banners have been created.</p>}
          </div>
          {pageInfo && (
            <nav aria-label="Banner pagination" className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
              <button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Previous</button>
              <span className="text-sm text-slate-500">{pageInfo.count} banners</span>
              <button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-slate-200 px-3 py-2 text-sm disabled:opacity-50">Next</button>
            </nav>
          )}
        </section>

        <form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="font-heading text-lg font-semibold text-slate-900">{editing ? "Edit banner" : "Create banner"}</h2><p className="text-sm text-slate-500">Image uploads accept common formats up to 5 MB.</p></div>
            {editing && <button type="button" onClick={reset} aria-label="Cancel banner edit" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>}
          </div>
          <label className={labelClass}>Title<input required maxLength={150} value={form.title} onChange={(e) => setForm((v) => ({ ...v, title: e.target.value }))} className={inputClass} /></label>
          <label className={labelClass}>Subtitle<input maxLength={250} value={form.subtitle} onChange={(e) => setForm((v) => ({ ...v, subtitle: e.target.value }))} className={inputClass} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Placement<select value={form.placement} onChange={(e) => setForm((v) => ({ ...v, placement: e.target.value as BannerForm["placement"] }))} className={inputClass}><option value="hero">Hero</option><option value="strip">Strip</option><option value="sidebar">Sidebar</option></select></label>
            <label className={labelClass}>Display position<input type="number" min={0} value={form.position} onChange={(e) => setForm((v) => ({ ...v, position: Number(e.target.value) }))} className={inputClass} /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>CTA label<input maxLength={40} value={form.cta_label} onChange={(e) => setForm((v) => ({ ...v, cta_label: e.target.value }))} className={inputClass} /></label>
            <label className={labelClass}>Destination URL<input maxLength={300} placeholder="/courses or https://..." value={form.link_url} onChange={(e) => setForm((v) => ({ ...v, link_url: e.target.value }))} className={inputClass} /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Starts at<input type="datetime-local" value={form.starts_at} onChange={(e) => setForm((v) => ({ ...v, starts_at: e.target.value }))} className={inputClass} /></label>
            <label className={labelClass}>Ends at<input type="datetime-local" value={form.ends_at} onChange={(e) => setForm((v) => ({ ...v, ends_at: e.target.value }))} className={inputClass} /></label>
          </div>
          <label className={labelClass}>Desktop image {editing ? "(leave blank to keep current)" : ""}
            <input ref={desktopRef} type="file" accept="image/*" required={!editing} onChange={(e) => setDesktopImage(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" />
          </label>
          <label className={labelClass}>Mobile image (optional)
            <input ref={mobileRef} type="file" accept="image/*" onChange={(e) => setMobileImage(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((v) => ({ ...v, is_active: e.target.checked }))} className="h-4 w-4 accent-emerald-700" />Active</label>
          <button type="submit" disabled={busy || resource.loading} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"><Plus className="h-4 w-4" />{busy ? "Saving..." : editing ? "Save banner" : "Create banner"}</button>
        </form>
      </div>
    </div>
  );
}
