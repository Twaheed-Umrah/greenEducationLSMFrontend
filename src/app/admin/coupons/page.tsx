"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Coupon = { id: number; code: string; description: string; kind: "coupon" | "offer" | "flash"; discount_type: "percent" | "flat"; value: string; max_discount: string | null; min_order_amount: string; valid_from: string | null; valid_to: string | null; usage_limit: number | null; per_user_limit: number; used_count: number; first_purchase_only: boolean; course_ids: number[]; is_active: boolean };
type Draft = { code: string; description: string; kind: Coupon["kind"]; discount_type: Coupon["discount_type"]; value: string; max_discount: string; min_order_amount: string; valid_from: string; valid_to: string; usage_limit: string; per_user_limit: string; first_purchase_only: boolean; course_ids: string; is_active: boolean };
const initialDraft: Draft = { code: "", description: "", kind: "coupon", discount_type: "percent", value: "", max_discount: "", min_order_amount: "0", valid_from: "", valid_to: "", usage_limit: "", per_user_limit: "1", first_purchase_only: false, course_ids: "", is_active: true };
function localDateValue(value: string | null) { if (!value) return ""; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }

export default function AdminCouponsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<Coupon> | Coupon[]>(`/admin/coupons/?page=${page}${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ""}`);
  const coupons = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  function resetEditor() { setEditing(null); setDraft(initialDraft); setError(""); }
  function startEdit(item: Coupon) {
    setEditing(item);
    setDraft({ code: item.code, description: item.description, kind: item.kind, discount_type: item.discount_type, value: item.value, max_discount: item.max_discount ?? "", min_order_amount: item.min_order_amount, valid_from: localDateValue(item.valid_from), valid_to: localDateValue(item.valid_to), usage_limit: item.usage_limit === null ? "" : String(item.usage_limit), per_user_limit: String(item.per_user_limit), first_purchase_only: item.first_purchase_only, course_ids: item.course_ids.join(", "), is_active: item.is_active });
    setError("");
  }
  async function saveCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ids = draft.course_ids.split(",").map((id) => id.trim()).filter(Boolean).map(Number);
    if (ids.some((id) => !Number.isInteger(id) || id < 1)) { setError("Course restrictions must be comma-separated positive course IDs."); return; }
    const value = Number(draft.value);
    if (!Number.isFinite(value) || value <= 0 || (draft.discount_type === "percent" && value > 100)) { setError("Discount value must be positive; percentage discounts cannot exceed 100."); return; }
    const payload = {
      code: draft.code.trim().toUpperCase(), description: draft.description.trim(), kind: draft.kind, discount_type: draft.discount_type, value,
      max_discount: draft.max_discount ? Number(draft.max_discount) : null, min_order_amount: Number(draft.min_order_amount || 0),
      valid_from: draft.valid_from ? new Date(draft.valid_from).toISOString() : null, valid_to: draft.valid_to ? new Date(draft.valid_to).toISOString() : null,
      usage_limit: draft.usage_limit ? Number(draft.usage_limit) : null, per_user_limit: Number(draft.per_user_limit), first_purchase_only: draft.first_purchase_only, course_ids: ids, is_active: draft.is_active,
    };
    if (payload.valid_from && payload.valid_to && new Date(payload.valid_to) <= new Date(payload.valid_from)) { setError("End date must be after start date."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      if (editing) await request<Coupon>(`/admin/coupons/${editing.id}/`, { method: "PATCH", body: payload });
      else await request<Coupon>("/admin/coupons/", { method: "POST", body: payload });
      setNotice(editing ? "Coupon updated." : "Coupon created.");
      resetEditor(); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save coupon."); }
    finally { setBusy(false); }
  }
  async function deleteCoupon(item: Coupon) {
    if (!window.confirm(`Delete "${item.code}"? Coupons with historical uses are deactivated by the backend instead of being removed.`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try { await request<void>(`/admin/coupons/${item.id}/`, { method: "DELETE" }); setNotice("Coupon deleted or deactivated to preserve usage history."); await resource.reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to delete coupon."); }
    finally { setBusyId(null); }
  }
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Finance</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Coupons &amp; offers</h1><p className="mt-1 text-slate-600">Manage customer-entered coupons, automatic offers, time windows, limits, and course restrictions.</p></div><button type="button" onClick={resetEditor} className="bg-emerald-800 px-4 py-2 text-sm font-semibold text-white">Create coupon</button></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)]">
        <section className="space-y-3"><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} aria-label="Search coupons" placeholder="Search code or description" className="h-10 w-full border border-slate-200 bg-white px-3 text-sm" /><RequestNotice loading={resource.loading} error={resource.error} />{coupons.map((coupon) => <article key={coupon.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{coupon.code} <span className="text-xs font-normal capitalize text-slate-500">· {coupon.kind} · {coupon.is_active ? "active" : "inactive"}</span></h2><p className="text-sm text-slate-600">{coupon.description || "No description"}</p></div><span className="text-sm font-semibold">{coupon.discount_type === "percent" ? `${coupon.value}%` : `₹${coupon.value}`} off</span></div><p className="text-xs text-slate-500">Used {coupon.used_count}{coupon.usage_limit === null ? "" : ` / ${coupon.usage_limit}`} · limit {coupon.per_user_limit}/user · {coupon.course_ids.length ? `course IDs: ${coupon.course_ids.join(", ")}` : "all courses"} · {coupon.is_active ? "enabled" : "disabled"}</p><div className="flex gap-2"><button type="button" onClick={() => startEdit(coupon)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === coupon.id} onClick={() => void deleteCoupon(coupon)} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40">Delete / deactivate</button></div></article>)}{!resource.loading && !resource.error && coupons.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No coupons found.</p>}
          {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} coupons · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}</section>
        <form onSubmit={saveCoupon} className="space-y-3 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold">{editing ? `Edit ${editing.code}` : "New coupon"}</h2>
          <label className="block text-xs font-medium">Code<input required maxLength={40} disabled={Boolean(editing)} value={draft.code} onChange={(event) => setDraft((current) => ({ ...current, code: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium">Description<input maxLength={255} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Kind<select value={draft.kind} onChange={(event) => setDraft((current) => ({ ...current, kind: event.target.value as Coupon["kind"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2 text-sm"><option value="coupon">Coupon</option><option value="offer">Automatic offer</option><option value="flash">Flash sale</option></select></label><label className="text-xs font-medium">Discount type<select value={draft.discount_type} onChange={(event) => setDraft((current) => ({ ...current, discount_type: event.target.value as Coupon["discount_type"] }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-2 text-sm"><option value="percent">Percent</option><option value="flat">Flat amount</option></select></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Value<input required type="number" min="0.01" max={draft.discount_type === "percent" ? "100" : undefined} step="0.01" value={draft.value} onChange={(event) => setDraft((current) => ({ ...current, value: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium">Max discount (optional)<input type="number" min="0" step="0.01" value={draft.max_discount} onChange={(event) => setDraft((current) => ({ ...current, max_discount: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Minimum order<input type="number" min="0" step="0.01" value={draft.min_order_amount} onChange={(event) => setDraft((current) => ({ ...current, min_order_amount: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium">Usage limit (blank = unlimited)<input type="number" min="1" step="1" value={draft.usage_limit} onChange={(event) => setDraft((current) => ({ ...current, usage_limit: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <label className="block text-xs font-medium">Per-user limit<input required type="number" min="1" step="1" value={draft.per_user_limit} onChange={(event) => setDraft((current) => ({ ...current, per_user_limit: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Valid from<input type="datetime-local" value={draft.valid_from} onChange={(event) => setDraft((current) => ({ ...current, valid_from: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-2 text-sm" /></label><label className="text-xs font-medium">Valid to<input type="datetime-local" value={draft.valid_to} onChange={(event) => setDraft((current) => ({ ...current, valid_to: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-2 text-sm" /></label></div>
          <label className="block text-xs font-medium">Course IDs (comma-separated; blank applies to all)<input value={draft.course_ids} onChange={(event) => setDraft((current) => ({ ...current, course_ids: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.first_purchase_only} onChange={(event) => setDraft((current) => ({ ...current, first_purchase_only: event.target.checked }))} />First purchase only</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label>
          <div className="flex gap-2"><button disabled={busy} className="flex-1 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create coupon"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
        </form>
      </div>
    </div>
  );
}
