"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CourseFAQ = { id: number; question: string; answer: string; position: number };

export default function CourseFAQsPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const validId = Number.isSafeInteger(courseId) && courseId > 0;
  const resource = useApiResource<Page<CourseFAQ> | CourseFAQ[]>(validId ? `/teacher/courses/${courseId}/faqs/` : null);
  const faqs = listResults(resource.data ?? []);
  const [editing, setEditing] = useState<CourseFAQ | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [position, setPosition] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function startEdit(faq: CourseFAQ) {
    setEditing(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setPosition(String(faq.position));
    setError("");
    setNotice("");
  }

  function clearForm() {
    setEditing(null);
    setQuestion("");
    setAnswer("");
    setPosition("0");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const body = { question: question.trim(), answer: answer.trim(), position: Number(position) };
    try {
      await request<CourseFAQ>(editing ? `/teacher/faqs/${editing.id}/` : `/teacher/courses/${courseId}/faqs/`, {
        method: editing ? "PATCH" : "POST",
        body,
      });
      setNotice(editing ? "FAQ updated." : "FAQ added.");
      clearForm();
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this FAQ.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(faq: CourseFAQ) {
    if (!window.confirm(`Delete the FAQ "${faq.question}"?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request<void>(`/teacher/faqs/${faq.id}/`, { method: "DELETE" });
      if (editing?.id === faq.id) clearForm();
      setNotice("FAQ deleted.");
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this FAQ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Course authoring</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course FAQs</h1><p className="mt-1 text-slate-600">Manage the questions and answers shown on course {validId ? `#${courseId}` : ""}.</p></header>
      {!validId && <p role="alert" className="text-sm text-rose-700">Invalid course identifier.</p>}
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <form onSubmit={save} className="space-y-4 border border-slate-200 bg-white p-5">
        <h2 className="font-heading text-lg font-bold text-slate-900">{editing ? "Edit FAQ" : "Add FAQ"}</h2>
        <label className="block text-sm font-medium text-slate-700">Question<input required maxLength={300} value={question} onChange={(event) => setQuestion(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <label className="block text-sm font-medium text-slate-700">Answer<textarea required value={answer} onChange={(event) => setAnswer(event.target.value)} rows={4} className="mt-1 w-full border border-slate-200 p-3" /></label>
        <label className="block max-w-xs text-sm font-medium text-slate-700">Display position<input type="number" min="0" value={position} onChange={(event) => setPosition(event.target.value)} className="mt-1 h-10 w-full border border-slate-200 px-3" /></label>
        <div className="flex gap-2"><button type="submit" disabled={!validId || busy} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><PlusCircle className="h-4 w-4" />{busy ? "Saving..." : editing ? "Save changes" : "Add FAQ"}</button>{editing && <button type="button" onClick={clearForm} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm"><X className="h-4 w-4" />Cancel</button>}</div>
      </form>
      <section className="space-y-3">{faqs.map((faq) => <article key={faq.id} className="flex flex-wrap items-start justify-between gap-4 border border-slate-200 bg-white p-5"><div><p className="font-semibold text-slate-900">{faq.question}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{faq.answer}</p><p className="mt-2 text-xs text-slate-400">Position {faq.position}</p></div><div className="flex gap-2"><button type="button" onClick={() => startEdit(faq)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs font-semibold"><Pencil className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busy} onClick={() => void remove(faq)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Delete</button></div></article>)}</section>
      {!resource.loading && !resource.error && faqs.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No FAQs have been added to this course.</p>}
    </div>
  );
}
