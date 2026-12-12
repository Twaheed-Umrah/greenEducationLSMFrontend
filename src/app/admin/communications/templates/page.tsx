"use client";

import { useMemo, useState } from "react";
import { listResults, request } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Template = { id: number; key: string; channel: string; language: string; subject: string; body: string; is_active: boolean };
type DefaultTemplate = { category: string; title: string; body: string; channels: string[]; placeholders: string[] };
type Defaults = Record<string, DefaultTemplate>;
type Draft = { key: string; channel: string; language: string; subject: string; body: string; is_active: boolean };
const channels = ["in_app", "email", "sms", "whatsapp", "push"];
const emptyDefaults: Defaults = {};

export default function AdminNotificationTemplatesPage() {
  const defaultsResource = useApiResource<Defaults>("/admin/notification-templates/defaults/");
  const templatesResource = useApiResource<Template[]>("/admin/notification-templates/");
  const templates = listResults(templatesResource.data ?? []);
  const defaults = defaultsResource.data ?? emptyDefaults;
  const keys = useMemo(() => Object.keys(defaults).sort(), [defaults]);
  const [editing, setEditing] = useState<Template | null>(null);
  const [draft, setDraft] = useState<Draft>({ key: "", channel: "in_app", language: "en", subject: "", body: "", is_active: true });
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function resetEditor() {
    setEditing(null);
    setDraft({ key: keys[0] ?? "", channel: "in_app", language: "en", subject: "", body: "", is_active: true });
    setError("");
  }

  function chooseDefault(key: string) {
    const item = defaults[key];
    setDraft((current) => ({
      ...current,
      key,
      channel: item?.channels[0] ?? current.channel,
      subject: item?.title ?? current.subject,
      body: item?.body ?? current.body,
    }));
  }

  async function editTemplate(template: Template) {
    setEditing(template);
    setDraft({
      key: template.key,
      channel: template.channel,
      language: template.language,
      subject: template.subject,
      body: template.body,
      is_active: template.is_active,
    });
    setError("");
  }

  async function saveTemplate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await request<Template>(`/admin/notification-templates/${editing.id}/`, { method: "PATCH", body: draft });
      else await request<Template>("/admin/notification-templates/", { method: "POST", body: draft });
      setNotice(editing ? "Notification template updated." : "Notification template override created.");
      resetEditor();
      await templatesResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save notification template.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteTemplate(template: Template) {
    if (!window.confirm(`Delete the ${template.channel} override for "${template.key}"? The built-in default will be used.`)) return;
    setBusyId(template.id);
    setError("");
    try {
      await request<void>(`/admin/notification-templates/${template.id}/`, { method: "DELETE" });
      if (editing?.id === template.id) resetEditor();
      setNotice("Override deleted; the built-in default will be used.");
      await templatesResource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete template override.");
    } finally {
      setBusyId(null);
    }
  }

  const selectedDefault = defaults[draft.key];
  const availableChannels = selectedDefault?.channels.length ? selectedDefault.channels : channels;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Communications</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Notification templates</h1><p className="mt-1 text-slate-600">Customize supported built-in notification keys. Placeholder validation is enforced by the backend.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <RequestNotice loading={defaultsResource.loading || templatesResource.loading} error={defaultsResource.error || templatesResource.error} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <section className="space-y-3"><h2 className="font-heading text-lg font-bold text-slate-900">Stored overrides ({templates.length})</h2>{templates.map((template) => <article key={template.id} className="flex flex-wrap items-start justify-between gap-3 border border-slate-200 bg-white p-4"><div><h3 className="font-semibold text-slate-900">{template.key} · {template.channel} · {template.language}</h3><p className="mt-1 text-sm text-slate-700">{template.subject}</p><p className="mt-1 line-clamp-2 text-xs text-slate-500">{template.body}</p><span className={`mt-2 inline-block text-xs ${template.is_active ? "text-emerald-700" : "text-slate-500"}`}>{template.is_active ? "Active" : "Inactive"}</span></div><div className="flex gap-2"><button type="button" onClick={() => void editTemplate(template)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold">Edit</button><button type="button" disabled={busyId === template.id} onClick={() => void deleteTemplate(template)} className="border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50">Delete override</button></div></article>)}{!templatesResource.loading && !templatesResource.error && templates.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No overrides stored. Notifications use built-in defaults.</p>}
          <div className="space-y-3 border-t border-slate-200 pt-4"><h2 className="font-heading text-lg font-bold text-slate-900">Built-in defaults</h2>{Object.entries(defaults).map(([key, item]) => <details key={key} className="border border-slate-200 bg-white p-4"><summary className="cursor-pointer text-sm font-semibold text-slate-900">{key} · {item.category}</summary><p className="mt-3 text-sm font-medium">{item.title}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{item.body}</p><p className="mt-2 text-xs text-slate-500">Channels: {item.channels.join(", ")} · Placeholders: {item.placeholders.map((value) => `{${value}}`).join(", ") || "none"}</p></details>)}</div>
        </section>
        <form onSubmit={saveTemplate} className="space-y-4 border border-slate-200 bg-white p-5"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? "Edit override" : "Create override"}</h2><p className="mt-1 text-xs text-slate-500">Only placeholders listed for the selected default are accepted.</p></div>
          <label className="block text-xs font-medium text-slate-700">Notification key<select required value={draft.key} disabled={Boolean(editing)} onChange={(event) => chooseDefault(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Select a default</option>{keys.map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Channel<select required value={draft.channel} disabled={Boolean(editing)} onChange={(event) => setDraft((current) => ({ ...current, channel: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{availableChannels.map((channel) => <option key={channel} value={channel}>{channel}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Language<input required maxLength={8} value={draft.language} disabled={Boolean(editing)} onChange={(event) => setDraft((current) => ({ ...current, language: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <p className="border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">Allowed placeholders: {selectedDefault?.placeholders.map((value) => `{${value}}`).join(", ") || "none"}</p>
          <label className="block text-xs font-medium text-slate-700">Subject/title<input required maxLength={200} value={draft.subject} onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-xs font-medium text-slate-700">Body<textarea required rows={7} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label>
          <div className="flex gap-2"><button type="submit" disabled={busy || !keys.length} className="flex-1 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create override"}</button>{editing && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
        </form>
      </div>
    </div>
  );
}
