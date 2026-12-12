"use client";

import { useState } from "react";
import { Award, Plus } from "lucide-react";
import { listResults, request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CriteriaType = "lessons" | "courses" | "streak";
type Badge = { id: number; code: string; name: string; description: string; points: number; criteria: Record<string, number | string>; is_active: boolean };
type Draft = { code: string; name: string; description: string; points: string; type: CriteriaType; threshold: string; is_active: boolean };
const emptyDraft: Draft = { code: "", name: "", description: "", points: "0", type: "lessons", threshold: "1", is_active: true };

export default function AdminBadgesPage() {
  const resource = useApiResource<Badge[]>("/admin/badges/");
  const badges = listResults(resource.data ?? []);
  const [editing, setEditing] = useState<Badge | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function resetEditor() {
    setEditing(null);
    setDraft(emptyDraft);
    setError("");
  }

  function editBadge(badge: Badge) {
    const type = badge.criteria.type === "courses" || badge.criteria.type === "streak" ? badge.criteria.type : "lessons";
    const amount = type === "streak" ? badge.criteria.days : badge.criteria.count;
    setEditing(badge);
    setDraft({
      code: badge.code,
      name: badge.name,
      description: badge.description,
      points: String(badge.points),
      type,
      threshold: String(amount ?? 1),
      is_active: badge.is_active,
    });
    setError("");
  }

  async function saveBadge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const threshold = Number(draft.threshold);
    const points = Number(draft.points);
    if (!Number.isInteger(threshold) || threshold < 1 || !Number.isInteger(points) || points < 0) {
      setError("Threshold must be a positive whole number and points must be zero or more.");
      return;
    }
    const criteria = draft.type === "streak" ? { type: draft.type, days: threshold } : { type: draft.type, count: threshold };
    const payload = {
      code: draft.code.trim().toLowerCase(),
      name: draft.name.trim(),
      description: draft.description.trim(),
      points,
      criteria,
      is_active: draft.is_active,
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await request<Badge>(`/admin/badges/${editing.id}/`, { method: "PATCH", body: payload });
      else await request<Badge>("/admin/badges/", { method: "POST", body: payload });
      setNotice(editing ? "Badge updated." : "Badge created.");
      resetEditor();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save badge.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(badge: Badge) {
    setBusyId(badge.id);
    setError("");
    setNotice("");
    try {
      await request<Badge>(`/admin/badges/${badge.id}/`, { method: "PATCH", body: { is_active: !badge.is_active } });
      setNotice(badge.is_active ? "Badge deactivated. Previously earned badges remain in learner history." : "Badge activated.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update badge status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Engagement</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Badge administration</h1><p className="mt-1 text-slate-600">Define lesson, course-completion, and learning-streak thresholds. Badges are awarded automatically.</p></div><button type="button" onClick={resetEditor} className="inline-flex items-center gap-2 bg-emerald-800 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" />New badge</button></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <section className="space-y-3"><h2 className="font-heading text-lg font-bold text-slate-900">Badges ({badges.length})</h2>{badges.map((badge) => <article key={badge.id} className="flex flex-wrap items-start justify-between gap-4 border border-slate-200 bg-white p-5"><div className="flex items-start gap-3"><Award className={`mt-0.5 h-5 w-5 ${badge.is_active ? "text-emerald-700" : "text-slate-400"}`} /><div><h3 className="font-semibold text-slate-900">{badge.name}<span className="ml-2 text-xs font-normal text-slate-500">({badge.code})</span></h3><p className="mt-1 text-sm text-slate-600">{badge.description || "No description"}</p><p className="mt-2 text-xs capitalize text-slate-500">{String(badge.criteria.type)} · {badge.criteria.type === "streak" ? badge.criteria.days : badge.criteria.count} required · {badge.points} points · {badge.is_active ? "active" : "inactive"}</p></div></div><div className="flex gap-2"><button type="button" onClick={() => editBadge(badge)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === badge.id} onClick={() => void toggleActive(badge)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">{badge.is_active ? "Deactivate" : "Activate"}</button></div></article>)}{!resource.loading && !resource.error && badges.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No badges are configured.</p>}</section>
        <form onSubmit={saveBadge} className="space-y-4 border border-slate-200 bg-white p-5"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? `Edit ${editing.name}` : "Create badge"}</h2><p className="mt-1 text-xs text-slate-500">The API supports creating and updating badges; deactivate a badge instead of deleting it.</p></div>
          <label className="block text-xs font-medium text-slate-700">Code<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={60} disabled={Boolean(editing)} value={draft.code} onChange={(event) => setDraft((current) => ({ ...current, code: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Name<input required maxLength={100} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Description<input maxLength={300} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Criteria type<select value={draft.type} onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value as CriteriaType }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="lessons">Completed lessons</option><option value="courses">Completed courses</option><option value="streak">Learning streak (days)</option></select></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">{draft.type === "streak" ? "Consecutive days" : "Required count"}<input required type="number" min="1" step="1" value={draft.threshold} onChange={(event) => setDraft((current) => ({ ...current, threshold: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Award points<input required type="number" min="0" step="1" value={draft.points} onChange={(event) => setDraft((current) => ({ ...current, points: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label>
          <div className="flex gap-2"><button type="submit" disabled={busy} className="flex-1 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create badge"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
        </form>
      </div>
    </div>
  );
}
