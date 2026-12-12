"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileUp, Plus, Trash2, Upload, X } from "lucide-react";
import { downloadFile, listResults, request, resolveMediaUrl, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string };
type QuestionOption = { id?: number; text: string; is_correct: boolean; match_text: string; position?: number };
type Question = {
  id: number;
  course: number | null;
  type: string;
  text: string;
  topic: string;
  difficulty: string;
  marks: string;
  negative_marks: string;
  explanation: string;
  hint: string;
  tags: string[];
  config: Record<string, unknown>;
  is_active: boolean;
  moderation: string;
  options: QuestionOption[];
  image_url: string | null;
  audio_url: string | null;
};
type QuestionDraft = {
  course: string;
  type: string;
  text: string;
  topic: string;
  difficulty: string;
  marks: string;
  negative_marks: string;
  explanation: string;
  hint: string;
  tags: string;
  config: string;
  is_active: boolean;
  options: QuestionOption[];
};
type ImportResult = { created: number; skipped: number; errors?: number; rows?: { row: number; errors: Record<string, string[]> }[] };

const questionTypes = ["single", "multiple", "true_false", "fill_blank", "short", "long", "matching", "ordering", "coding"];
const emptyDraft = (course = ""): QuestionDraft => ({
  course, type: "single", text: "", topic: "", difficulty: "medium", marks: "1", negative_marks: "0",
  explanation: "", hint: "", tags: "", config: "{}", is_active: true,
  options: [{ text: "", is_correct: true, match_text: "" }, { text: "", is_correct: false, match_text: "" }],
});

export default function TeacherQuestionBankPage() {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = useMemo(() => listResults(coursesResource.data ?? []), [coursesResource.data]);
  const [courseId, setCourseId] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [moderation, setModeration] = useState("");
  const [active, setActive] = useState("");
  const [topic, setTopic] = useState("");
  const [tag, setTag] = useState("");
  const [scope, setScope] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Question | null>(null);
  const [draft, setDraft] = useState<QuestionDraft>(emptyDraft());
  const [busy, setBusy] = useState(false);
  const [busyQuestionId, setBusyQuestionId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [skipInvalid, setSkipInvalid] = useState(false);

  const params = new URLSearchParams({ page: String(page) });
  if (courseId) params.set("course", courseId);
  if (query.trim()) params.set("q", query.trim());
  if (type) params.set("type", type);
  if (difficulty) params.set("difficulty", difficulty);
  if (moderation) params.set("moderation", moderation);
  if (active) params.set("is_active", active);
  if (topic.trim()) params.set("topic", topic.trim());
  if (tag.trim()) params.set("tag", tag.trim());
  if (scope) params.set("scope", scope);
  const questionPath = `/teacher/questions/?${params.toString()}`;
  const resource = useApiResource<Page<Question> | Question[]>(questionPath);
  const questions = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  function resetEditor() {
    setEditing(null);
    setDraft(emptyDraft(courseId));
  }

  async function editQuestion(question: Question) {
    setBusyQuestionId(question.id);
    setError("");
    try {
      const current = await request<Question>(`/teacher/questions/${question.id}/`);
      setEditing(current);
      setDraft({
        course: current.course === null ? "" : String(current.course),
        type: current.type,
        text: current.text,
        topic: current.topic,
        difficulty: current.difficulty,
        marks: current.marks,
        negative_marks: current.negative_marks,
        explanation: current.explanation,
        hint: current.hint,
        tags: current.tags.join(", "),
        config: JSON.stringify(current.config ?? {}, null, 2),
        is_active: current.is_active,
        options: current.options.map(({ text, is_correct, match_text }) => ({ text, is_correct, match_text })),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load question details.");
    } finally {
      setBusyQuestionId(null);
    }
    document.getElementById("question-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function saveQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let config: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(draft.config);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Configuration must be a JSON object.");
      config = parsed as Record<string, unknown>;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Configuration must be valid JSON.");
      return;
    }
    const body = {
      course: draft.course ? Number(draft.course) : null,
      type: draft.type,
      text: draft.text.trim(),
      topic: draft.topic.trim(),
      difficulty: draft.difficulty,
      marks: draft.marks,
      negative_marks: draft.negative_marks,
      explanation: draft.explanation,
      hint: draft.hint,
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      config,
      is_active: draft.is_active,
      options: draft.options.filter((option) => option.text.trim()).map((option) => ({
        text: option.text.trim(),
        is_correct: option.is_correct,
        match_text: option.match_text.trim(),
      })),
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<Question>(editing ? `/teacher/questions/${editing.id}/` : "/teacher/questions/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      setNotice(editing ? "Question updated." : "Question created.");
      resetEditor();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this question.");
    } finally {
      setBusy(false);
    }
  }

  async function duplicateQuestion(question: Question) {
    setBusyQuestionId(question.id);
    setError("");
    setNotice("");
    try {
      const copy = await request<Question>(`/teacher/questions/${question.id}/duplicate/`, { method: "POST", body: {} });
      setNotice(`Created a copy of question #${question.id} as #${copy.id}.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to duplicate this question.");
    } finally {
      setBusyQuestionId(null);
    }
  }

  async function deactivateQuestion(question: Question) {
    if (!window.confirm("Deactivate this question? It will stay in existing quiz snapshots but will no longer be used in new attempts.")) return;
    setBusyQuestionId(question.id);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/questions/${question.id}/`, { method: "DELETE" });
      setNotice("Question deactivated.");
      if (editing?.id === question.id) resetEditor();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to deactivate this question.");
    } finally {
      setBusyQuestionId(null);
    }
  }

  async function uploadMedia(question: Question, kind: "image" | "audio", file?: File) {
    if (!file) return;
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", file);
    setBusyQuestionId(question.id);
    setError("");
    setNotice("");
    try {
      await request<Question>(`/teacher/questions/${question.id}/media/`, { method: "POST", body: form });
      setNotice(`${kind === "image" ? "Image" : "Audio"} uploaded.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to upload ${kind}.`);
    } finally {
      setBusyQuestionId(null);
    }
  }

  async function removeMedia(question: Question, kind: "image" | "audio") {
    setBusyQuestionId(question.id);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/questions/${question.id}/media/?kind=${kind}`, { method: "DELETE" });
      setNotice(`${kind === "image" ? "Image" : "Audio"} removed.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to remove ${kind}.`);
    } finally {
      setBusyQuestionId(null);
    }
  }

  async function importQuestions(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (!(form.get("file") instanceof File)) {
      setError("Choose a CSV or XLSX file first.");
      return;
    }
    if (courseId) form.set("course", courseId);
    form.set("skip_invalid", String(skipInvalid));
    setBusy(true);
    setError("");
    setNotice("");
    setImportResult(null);
    try {
      const result = await request<ImportResult>("/teacher/questions/import/", { method: "POST", body: form });
      setImportResult(result);
      setNotice(`Import complete: ${result.created} created, ${result.skipped} skipped.`);
      await resource.reload();
      formElement.reset();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to import questions.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadExport(format: "csv" | "xlsx") {
    setBusy(true);
    setError("");
    try {
      await downloadFile(`/teacher/questions/export/?${params.toString()}&fmt=${format}`, `questions.${format}`);
      setNotice(`Question export downloaded (${format.toUpperCase()}).`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to export questions.");
    } finally {
      setBusy(false);
    }
  }

  function updateOption(index: number, patch: Partial<QuestionOption>) {
    setDraft((current) => ({ ...current, options: current.options.map((option, optionIndex) => optionIndex === index ? { ...option, ...patch } : option) }));
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Assessments</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Question bank</h1><p className="mt-1 text-slate-600">Create and manage all supported question types, import/export files, and attach media.</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void downloadFile("/teacher/questions/template/", "question-import-template.csv").catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to download template."))} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Download className="h-4 w-4" />Import template</button><button type="button" onClick={() => { resetEditor(); document.getElementById("question-editor")?.scrollIntoView({ behavior: "smooth" }); }} className="inline-flex items-center gap-2 bg-blue-700 px-3 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" />New question</button></div></header>
      {(error || notice) && <p role={error ? "alert" : "status"} className={`border p-3 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{error || notice}</p>}

      <section className="space-y-3 border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-900">Import question file</h2>
        <form onSubmit={importQuestions} className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
          <label className="text-xs font-medium text-slate-700">CSV or XLSX<input name="file" type="file" accept=".csv,.xlsx" required className="mt-1 block w-full text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2" /></label>
          <label className="flex items-center gap-2 pb-2 text-sm text-slate-600"><input type="checkbox" checked={skipInvalid} onChange={(event) => setSkipInvalid(event.target.checked)} />Skip invalid rows</label>
          <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-2 bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"><FileUp className="h-4 w-4" />{busy ? "Importing…" : "Import questions"}</button>
        </form>
        {importResult && <div className="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-700"><p>{importResult.created} created · {importResult.skipped} skipped</p>{importResult.rows?.map((row) => <p key={row.row} className="text-xs text-rose-700">Row {row.row}: {Object.entries(row.errors).map(([field, messages]) => `${field}: ${messages.join(", ")}`).join("; ")}</p>)}</div>}
      </section>

      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3 xl:grid-cols-6">
        <label className="text-xs font-medium text-slate-700 md:col-span-2">Search<input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" placeholder="Question text or topic" /></label>
        <label className="text-xs font-medium text-slate-700">Course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); if (event.target.value) setScope(""); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All my questions</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-700">Scope<select value={scope} onChange={(event) => { setScope(event.target.value); if (event.target.value) setCourseId(""); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All scopes</option><option value="global">Global questions</option></select></label>
        <label className="text-xs font-medium text-slate-700">Type<select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All types</option>{questionTypes.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-700">Difficulty<select value={difficulty} onChange={(event) => { setDifficulty(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All</option>{["easy", "medium", "hard"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-700">Moderation<select value={moderation} onChange={(event) => { setModeration(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All</option>{["approved", "flagged", "removed"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-medium text-slate-700">Active status<select value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
        <label className="text-xs font-medium text-slate-700">Exact topic<input value={topic} onChange={(event) => { setTopic(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
        <label className="text-xs font-medium text-slate-700">Tag<input value={tag} onChange={(event) => { setTag(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-600">{pageData ? `${pageData.count} questions` : `${questions.length} questions`}</p><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void downloadExport("csv")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"><Download className="h-3.5 w-3.5" />CSV</button><button type="button" disabled={busy} onClick={() => void downloadExport("xlsx")} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"><Download className="h-3.5 w-3.5" />XLSX</button></div></div>
      <RequestNotice loading={resource.loading || coursesResource.loading} error={resource.error ?? coursesResource.error} />
      <div className="space-y-3">{questions.map((question) => <article key={question.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{question.text}</h2><p className="mt-1 text-xs capitalize text-slate-500">{question.type.replaceAll("_", " ")} · {question.difficulty} · {question.marks} marks · {question.topic || "No topic"} · {question.moderation}{question.is_active ? "" : " · inactive"}</p></div><div className="flex gap-2"><button type="button" disabled={busyQuestionId === question.id} onClick={() => editQuestion(question)} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">Edit</button><button type="button" disabled={busyQuestionId === question.id} onClick={() => void duplicateQuestion(question)} aria-label={`Duplicate question ${question.id}`} className="border border-slate-300 p-2 text-slate-700 disabled:opacity-50"><Copy className="h-3.5 w-3.5" /></button><button type="button" disabled={busyQuestionId === question.id || !question.is_active} onClick={() => void deactivateQuestion(question)} aria-label={`Deactivate question ${question.id}`} className="border border-rose-200 p-2 text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /></button></div></div>
        {question.options.length > 0 && <ul className="grid gap-2 sm:grid-cols-2">{question.options.map((option, index) => <li key={option.id ?? index} className={`border p-2 text-sm ${option.is_correct ? "border-emerald-200 bg-emerald-50" : "border-slate-100"}`}>{option.text}{option.match_text ? ` → ${option.match_text}` : ""}{option.is_correct ? " · correct" : ""}</li>)}</ul>}
        {question.image_url && <div className="flex flex-wrap items-center gap-3 text-xs"><a target="_blank" rel="noreferrer" href={resolveMediaUrl(question.image_url) ?? "#"} className="text-blue-700 underline">View question image</a><button type="button" disabled={busyQuestionId === question.id} onClick={() => void removeMedia(question, "image")} className="text-rose-700 underline">Remove image</button></div>}
        {question.audio_url && <div className="flex flex-wrap items-center gap-3 text-xs"><a target="_blank" rel="noreferrer" href={resolveMediaUrl(question.audio_url) ?? "#"} className="text-blue-700 underline">Listen / download audio</a><button type="button" disabled={busyQuestionId === question.id} onClick={() => void removeMedia(question, "audio")} className="text-rose-700 underline">Remove audio</button></div>}
        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs"><label className="inline-flex cursor-pointer items-center gap-1 text-slate-700"><Upload className="h-3.5 w-3.5" />Upload image<input type="file" accept="image/*" className="sr-only" disabled={busyQuestionId === question.id} onChange={(event) => { const input = event.currentTarget; void uploadMedia(question, "image", input.files?.[0]).finally(() => { input.value = ""; }); }} /></label><label className="inline-flex cursor-pointer items-center gap-1 text-slate-700"><Upload className="h-3.5 w-3.5" />Upload audio<input type="file" accept="audio/*" className="sr-only" disabled={busyQuestionId === question.id} onChange={(event) => { const input = event.currentTarget; void uploadMedia(question, "audio", input.files?.[0]).finally(() => { input.value = ""; }); }} /></label></div>
      </article>)}</div>
      {!resource.loading && !resource.error && questions.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No questions match these filters.</p>}
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}

      <section id="question-editor" className="scroll-mt-5 border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{editing ? `Edit question #${editing.id}` : "Create a question"}</h2><p className="mt-1 text-xs text-slate-500">Use options for choice/matching/ordering questions and the JSON config for type-specific answer rules.</p></div>{editing && <button type="button" onClick={resetEditor} aria-label="Cancel editing" className="border border-slate-200 p-2"><X className="h-4 w-4" /></button>}</div>
        <form onSubmit={saveQuestion} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-medium text-slate-700">Course<select value={draft.course} onChange={(event) => setDraft((current) => ({ ...current, course: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm"><option value="">Global question</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-700">Question type<select value={draft.type} onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{questionTypes.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>
            <label className="text-xs font-medium text-slate-700">Difficulty<select value={draft.difficulty} onChange={(event) => setDraft((current) => ({ ...current, difficulty: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3 text-sm">{["easy", "medium", "hard"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="flex items-center gap-2 pt-5 text-sm text-slate-700"><input type="checkbox" checked={draft.is_active} onChange={(event) => setDraft((current) => ({ ...current, is_active: event.target.checked }))} />Active</label>
          </div>
          <label className="block text-xs font-medium text-slate-700">Question text<textarea value={draft.text} onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))} maxLength={10000} required rows={3} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-medium text-slate-700">Topic<input value={draft.topic} onChange={(event) => setDraft((current) => ({ ...current, topic: event.target.value }))} maxLength={120} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Marks<input type="number" min="0.01" step="0.01" required value={draft.marks} onChange={(event) => setDraft((current) => ({ ...current, marks: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Negative marks<input type="number" min="0" step="0.01" value={draft.negative_marks} onChange={(event) => setDraft((current) => ({ ...current, negative_marks: event.target.value }))} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label></div>
          <label className="block text-xs font-medium text-slate-700">Tags (comma-separated)<input value={draft.tags} onChange={(event) => setDraft((current) => ({ ...current, tags: event.target.value }))} maxLength={1000} className="mt-1 h-10 w-full border border-slate-200 px-3 text-sm" /></label>
          <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-700">Explanation<textarea value={draft.explanation} onChange={(event) => setDraft((current) => ({ ...current, explanation: event.target.value }))} maxLength={10000} rows={3} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Hint<textarea value={draft.hint} onChange={(event) => setDraft((current) => ({ ...current, hint: event.target.value }))} maxLength={500} rows={3} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label></div>
          <div className="space-y-2"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-800">Options / pairs</h3><button type="button" onClick={() => setDraft((current) => ({ ...current, options: [...current.options, { text: "", is_correct: false, match_text: "" }] }))} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><Plus className="h-3.5 w-3.5" />Add option</button></div>{draft.options.map((option, index) => <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]"><input value={option.text} onChange={(event) => updateOption(index, { text: event.target.value })} maxLength={500} aria-label={`Option ${index + 1}`} placeholder={draft.type === "matching" ? "Prompt / left item" : `Option ${index + 1}`} className="h-9 border border-slate-200 px-3 text-sm" /><input value={option.match_text} onChange={(event) => updateOption(index, { match_text: event.target.value })} maxLength={500} aria-label={`Match for option ${index + 1}`} placeholder="Match target (if applicable)" className="h-9 border border-slate-200 px-3 text-sm" /><label className="flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={option.is_correct} onChange={(event) => updateOption(index, { is_correct: event.target.checked })} />Correct</label><button type="button" onClick={() => setDraft((current) => ({ ...current, options: current.options.filter((_, optionIndex) => optionIndex !== index) }))} aria-label={`Remove option ${index + 1}`} className="p-2 text-rose-700"><Trash2 className="h-4 w-4" /></button></div>)}</div>
          <label className="block text-xs font-medium text-slate-700">Type-specific config (JSON object)<textarea value={draft.config} onChange={(event) => setDraft((current) => ({ ...current, config: event.target.value }))} rows={5} spellCheck={false} className="mt-1 w-full border border-slate-200 p-3 font-mono text-xs" /></label>
          <div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className="inline-flex items-center gap-2 bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Check className="h-4 w-4" />{busy ? "Saving…" : editing ? "Save changes" : "Create question"}</button>{editing && <button type="button" disabled={busy} onClick={resetEditor} className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>}</div>
        </form>
      </section>
    </div>
  );
}
