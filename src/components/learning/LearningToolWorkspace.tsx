"use client";

import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { downloadFile, listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type ToolMode = "notes" | "bookmarks" | "highlights";
type Course = { enrollment_id: number; course: { id: number; title: string }; status: string };
type Lesson = { id: number; title: string; type: string; locked: boolean };
type Outline = { sections: { id: number; title: string; lessons: Lesson[] }[] };
type Entry = { id: number; lesson: number; lesson_title: string; course: number; content?: string; text?: string; note?: string; color?: string; label?: string; anchor?: Record<string, unknown>; position_seconds?: number; created_at: string };
type Draft = { lesson: string; content: string; note: string; label: string; position_seconds: string; color: string };
const emptyDraft: Draft = { lesson: "", content: "", note: "", label: "", position_seconds: "0", color: "yellow" };
const colors = ["yellow", "green", "blue", "pink", "orange"];
const highlightedLessonTypes = new Set(["text", "document", "slides", "pdf", "link", "code"]);
const singularLabels: Record<ToolMode, string> = { notes: "note", bookmarks: "bookmark", highlights: "highlight" };

export function LearningToolWorkspace({ mode }: { mode: ToolMode }) {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/my-courses/");
  const courses = listResults(coursesResource.data ?? []);
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const outlineResource = useApiResource<Outline>(courseId ? `/my-courses/${courseId}/outline/` : null, true, Boolean(courseId));
  const path = courseId ? `/learn/${mode}/?course=${courseId}&page=${page}` : null;
  const resource = useApiResource<Page<Entry> | Entry[]>(path, true, Boolean(path));
  const entries = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  const lessons = (outlineResource.data?.sections ?? []).flatMap((section) => section.lessons.filter((lesson) => !lesson.locked && (mode !== "highlights" || highlightedLessonTypes.has(lesson.type))));
  const title = mode === "notes" ? "My notes" : mode === "bookmarks" ? "Bookmarks" : "Highlights";
  const singular = singularLabels[mode];
  const endpoint = `/learn/${mode}/`;

  function resetEditor() {
    setEditingId(null);
    setDraft(emptyDraft);
    setError("");
  }

  function editEntry(entry: Entry) {
    setEditingId(entry.id);
    setDraft({
      lesson: String(entry.lesson),
      content: entry.content ?? entry.text ?? "",
      note: entry.note ?? "",
      label: entry.label ?? "",
      position_seconds: String(entry.position_seconds ?? 0),
      color: entry.color ?? "yellow",
    });
    setError("");
  }

  async function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const position = Number(draft.position_seconds);
    if (!editingId && (!Number.isInteger(Number(draft.lesson)) || Number(draft.lesson) < 1)) {
      setError("Select an available lesson.");
      return;
    }
    if (mode !== "highlights" && !editingId && (!Number.isInteger(position) || position < 0 || position > 86400)) {
      setError("Timestamp must be a whole number between 0 and 86400 seconds.");
      return;
    }
    if (mode === "notes" && !draft.content.trim()) { setError("Note content is required."); return; }
    if (mode === "highlights" && !editingId && !draft.content.trim()) { setError("Highlighted text is required."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      let payload: Record<string, unknown>;
      if (mode === "notes") payload = editingId ? { content: draft.content.trim(), position_seconds: position } : { lesson: Number(draft.lesson), content: draft.content.trim(), position_seconds: position };
      else if (mode === "bookmarks") payload = editingId ? { label: draft.label.trim() } : { lesson: Number(draft.lesson), position_seconds: position, label: draft.label.trim() };
      else payload = editingId ? { note: draft.note.trim(), color: draft.color } : { lesson: Number(draft.lesson), text: draft.content.trim(), note: draft.note.trim(), color: draft.color, anchor: {} };
      if (editingId) await request<Entry>(`${endpoint}${editingId}/`, { method: "PATCH", body: payload });
      else await request<Entry>(endpoint, { method: "POST", body: payload });
      setNotice(editingId ? `${title} updated.` : `${title} saved.`);
      resetEditor(); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : `Unable to save ${mode}.`); }
    finally { setBusy(false); }
  }

  async function deleteEntry(entry: Entry) {
    if (!window.confirm(`Delete this ${singular} from "${entry.lesson_title}"?`)) return;
    setBusyId(entry.id); setError(""); setNotice("");
    try {
      await request<void>(`${endpoint}${entry.id}/`, { method: "DELETE" });
      if (editingId === entry.id) resetEditor();
      setNotice(`${title} item deleted.`); await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : `Unable to delete ${mode}.`); }
    finally { setBusyId(null); }
  }

  async function exportNotes(fmt: "md" | "txt" | "csv") {
    if (!courseId) return;
    setBusy(true); setError("");
    try { await downloadFile(`/learn/notes/export/?course=${courseId}&fmt=${fmt}`, `notes-course-${courseId}.${fmt}`); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to export notes."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Learning tools</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-slate-600">{mode === "notes" ? "Capture and export private notes linked to lesson timestamps." : mode === "bookmarks" ? "Save, rename, and remove lesson timestamps for quick review." : "Save and organize highlights from text and document lessons."}</p></div>{mode === "notes" && <div className="flex gap-2">{(["md", "txt", "csv"] as const).map((fmt) => <button key={fmt} type="button" disabled={!courseId || busy} onClick={() => void exportNotes(fmt)} className="inline-flex items-center gap-1 border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase disabled:opacity-40"><Download className="h-3.5 w-3.5" />{fmt}</button>)}</div>}</header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <label className="block max-w-xl text-sm font-medium text-slate-700">Course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(1); resetEditor(); setNotice(""); }} className="mt-1 h-11 w-full border border-slate-200 bg-white px-3"><option value="">Select an enrolled course</option>{courses.map((item) => <option key={item.course.id} value={item.course.id}>{item.course.title}</option>)}</select></label>
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      {courseId && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{entries.map((entry) => <article key={entry.id} className="space-y-2 border border-slate-200 bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{entry.lesson_title}</h2><p className="text-xs text-slate-500">{mode === "notes" ? `${entry.position_seconds ?? 0}s · ${new Date(entry.created_at).toLocaleString()}` : mode === "bookmarks" ? `${entry.position_seconds ?? 0}s · ${entry.label || "No label"}` : `${entry.color} · ${new Date(entry.created_at).toLocaleString()}`}</p></div><div className="flex gap-2"><button type="button" onClick={() => editEntry(entry)} aria-label={`Edit ${mode} item ${entry.id}`} className="border border-slate-300 p-2 text-slate-600"><Pencil className="h-3.5 w-3.5" /></button><button type="button" disabled={busyId === entry.id} onClick={() => void deleteEntry(entry)} aria-label={`Delete ${mode} item ${entry.id}`} className="border border-rose-200 p-2 text-rose-700 disabled:opacity-40"><Trash2 className="h-3.5 w-3.5" /></button></div></div>{mode === "notes" ? <p className="whitespace-pre-wrap text-sm text-slate-700">{entry.content}</p> : mode === "bookmarks" ? null : <><p className="whitespace-pre-wrap border-l-2 border-amber-300 pl-3 text-sm text-slate-700">{entry.text}</p>{entry.note && <p className="text-sm text-slate-500">{entry.note}</p>}</>}</article>)}{entries.length === 0 && !resource.loading && !resource.error && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No {mode} recorded for this course.</p>}
          {pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} items · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}</section>
        <form onSubmit={saveEntry} className="space-y-4 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold text-slate-900">{editingId ? `Edit ${singular}` : `Add ${singular}`}</h2>
          {!editingId && <label className="block text-xs font-medium text-slate-700">Lesson<select required value={draft.lesson} onChange={(event) => setDraft((current) => ({ ...current, lesson: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Select a lesson</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title} · {lesson.type}</option>)}</select></label>}
          {mode === "notes" && <><label className="block text-xs font-medium text-slate-700">Note<input required maxLength={5000} value={draft.content} onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="block text-xs font-medium text-slate-700">Timestamp in seconds<input required type="number" min="0" max="86400" step="1" value={draft.position_seconds} onChange={(event) => setDraft((current) => ({ ...current, position_seconds: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></>}
          {mode === "bookmarks" && <>{!editingId && <label className="block text-xs font-medium text-slate-700">Timestamp in seconds<input required type="number" min="0" max="86400" step="1" value={draft.position_seconds} onChange={(event) => setDraft((current) => ({ ...current, position_seconds: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>}<label className="block text-xs font-medium text-slate-700">Label<input maxLength={120} value={draft.label} onChange={(event) => setDraft((current) => ({ ...current, label: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></>}
          {mode === "highlights" && <>{!editingId && <label className="block text-xs font-medium text-slate-700">Highlighted text<textarea required maxLength={1000} rows={3} value={draft.content} onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>}<label className="block text-xs font-medium text-slate-700">Personal note<textarea maxLength={500} rows={2} value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label><label className="block text-xs font-medium text-slate-700">Color<select value={draft.color} onChange={(event) => setDraft((current) => ({ ...current, color: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{colors.map((color) => <option key={color} value={color}>{color}</option>)}</select></label></>}
          <div className="flex gap-2"><button disabled={busy || (!editingId && !lessons.length)} className="inline-flex flex-1 items-center justify-center gap-2 bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus className="h-4 w-4" />{busy ? "Saving…" : editingId ? "Save changes" : `Save ${singular}`}</button>{editingId && <button type="button" onClick={resetEditor} className="border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>}</div>
          {mode === "highlights" && <p className="text-xs text-slate-500">The backend permits highlights for text and document-style lesson types only. Content is saved as selected text with an optional note; anchors are currently empty.</p>}
        </form>
      </div>}
    </div>
  );
}
