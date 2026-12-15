"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Plus, Trash2, Upload, Video } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";

type ResourceItem = {
  id: number;
  title: string;
  original_name?: string;
  size_bytes?: number;
};

type LessonItem = {
  id: number;
  section: number;
  title: string;
  type: string;
  is_preview: boolean;
  external_url?: string;
  has_video?: boolean;
  has_document?: boolean;
  resources?: ResourceItem[];
};

type SectionItem = {
  id: number;
  title: string;
  position: number;
  lessons: LessonItem[];
};

type Props = {
  courseId: number;
  courseTitle: string;
  onClose: () => void;
};

export function CourseCurriculumModal({ courseId, courseTitle, onClose }: Props) {
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [lessonForms, setLessonForms] = useState<Record<number, { title: string; type: string; externalUrl: string; isPreview: boolean }>>({});
  const [resourceTitles, setResourceTitles] = useState<Record<number, string>>({});

  const fetchCurriculum = useCallback(async () => {
    const secResp = await request<Page<SectionItem> | SectionItem[]>(`/teacher/courses/${courseId}/sections/`);
    const baseSections = listResults(secResp);
    return Promise.all(
      baseSections.map(async (sec) => {
        const lResp = await request<Page<LessonItem> | LessonItem[]>(`/teacher/sections/${sec.id}/lessons/`);
        return { ...sec, lessons: listResults(lResp) };
      }),
    );
  }, [courseId]);

  const loadCurriculum = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSections(await fetchCurriculum());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load curriculum.");
    } finally {
      setLoading(false);
    }
  }, [fetchCurriculum]);

  useEffect(() => {
    let active = true;
    fetchCurriculum()
      .then((data) => {
        if (active) setSections(data);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load curriculum.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCurriculum]);

  async function addSection(e: React.FormEvent) {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(`/teacher/courses/${courseId}/sections/`, {
        method: "POST",
        body: { title: newSectionTitle.trim() },
      });
      setNewSectionTitle("");
      setNotice("Section added.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to add section.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSection(sectionId: number) {
    if (!window.confirm("Delete this section and its lessons?")) return;
    setBusy(true);
    setError("");
    try {
      await request(`/teacher/sections/${sectionId}/`, { method: "DELETE" });
      setNotice("Section deleted.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete section.");
    } finally {
      setBusy(false);
    }
  }

  function getLessonForm(sectionId: number) {
    return lessonForms[sectionId] ?? { title: "", type: "video", externalUrl: "", isPreview: false };
  }

  async function addLesson(e: React.FormEvent, sectionId: number) {
    e.preventDefault();
    const form = getLessonForm(sectionId);
    if (!form.title.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request("/teacher/lessons/", {
        method: "POST",
        body: {
          section: sectionId,
          title: form.title.trim(),
          type: form.type,
          external_url: form.externalUrl.trim(),
          is_preview: form.isPreview,
          allow_download: true,
        },
      });
      setLessonForms((prev) => ({ ...prev, [sectionId]: { title: "", type: "video", externalUrl: "", isPreview: false } }));
      setNotice("Class/lesson added. You can now upload video or PDF notes below.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to add lesson.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteLesson(lessonId: number) {
    if (!window.confirm("Delete this lesson?")) return;
    setBusy(true);
    setError("");
    try {
      await request(`/teacher/lessons/${lessonId}/`, { method: "DELETE" });
      setNotice("Lesson deleted.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete lesson.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(lessonId: number, kind: "video" | "resource", file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      if (kind === "resource") {
        fd.append("title", resourceTitles[lessonId]?.trim() || file.name);
      }
      await request(`/teacher/lessons/${lessonId}/upload/`, { method: "POST", body: fd });
      if (kind === "resource") {
        setResourceTitles((prev) => ({ ...prev, [lessonId]: "" }));
      }
      setNotice(kind === "video" ? "Class video uploaded." : "Notes/PDF uploaded.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Unable to upload ${kind}.`);
    } finally {
      setBusy(false);
    }
  }

  async function deleteResource(lessonId: number, resourceId: number) {
    setBusy(true);
    setError("");
    try {
      await request(`/teacher/lessons/${lessonId}/resources/${resourceId}/`, { method: "DELETE" });
      setNotice("Attachment removed.");
      await loadCurriculum();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to remove attachment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Manage curriculum and videos" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <section className="max-h-[92vh] w-full max-w-4xl overflow-y-auto bg-white p-5 shadow-xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900">Curriculum, Class Videos &amp; PDF Notes</h2>
            <p className="mt-1 text-sm text-slate-500">{courseTitle}</p>
          </div>
          <button type="button" onClick={onClose} className="border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Close
          </button>
        </div>

        {error && <p role="alert" className="mb-3 border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {notice && <p role="status" className="mb-3 border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}

        <form onSubmit={(e) => void addSection(e)} className="mb-6 flex flex-wrap gap-2 border border-slate-200 bg-slate-50 p-3">
          <input
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="New syllabus section (e.g. Module 1: ChatGPT Foundations)"
            required
            className="h-10 flex-1 border border-slate-200 bg-white px-3 text-sm"
          />
          <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-1.5 bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50">
            <Plus className="h-4 w-4" /> Add Section
          </button>
        </form>

        {loading && <p className="py-6 text-sm text-slate-500">Loading syllabus...</p>}

        {!loading && sections.length === 0 && (
          <p className="border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No syllabus sections yet. Add a section above to upload class videos and PDF notes.
          </p>
        )}

        <div className="space-y-5">
          {sections.map((section, sIdx) => {
            const form = getLessonForm(section.id);
            return (
              <div key={section.id} className="border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <h3 className="font-heading text-sm font-bold text-slate-900">
                    Section {sIdx + 1}: {section.title}
                  </h3>
                  <button type="button" disabled={busy} onClick={() => void deleteSection(section.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" /> Delete Section
                  </button>
                </div>

                <div className="divide-y divide-slate-100 p-4">
                  {section.lessons.map((lesson, lIdx) => (
                    <div key={lesson.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {lIdx + 1}. {lesson.title}{" "}
                            <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium uppercase text-slate-600">{lesson.type}</span>
                            {lesson.is_preview && <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">Free preview</span>}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {lesson.has_video ? "Video uploaded" : lesson.external_url ? `Video URL: ${lesson.external_url}` : "No video attached yet"}
                          </p>
                        </div>
                        <button type="button" disabled={busy} onClick={() => void deleteLesson(lesson.id)} className="text-xs font-semibold text-rose-600 hover:underline">
                          Remove
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                          <Video className="h-3.5 w-3.5 text-violet-700" />
                          {lesson.has_video ? "Replace Class Video" : "Upload Class Video"}
                          <input type="file" accept="video/*" className="hidden" disabled={busy} onChange={(e) => void handleFileUpload(lesson.id, "video", e.target.files?.[0])} />
                        </label>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            value={resourceTitles[lesson.id] ?? ""}
                            onChange={(e) => setResourceTitles((prev) => ({ ...prev, [lesson.id]: e.target.value }))}
                            placeholder="Note/PDF title (optional)"
                            className="h-8 w-44 border border-slate-200 px-2 text-xs"
                          />
                          <label className="inline-flex cursor-pointer items-center gap-1.5 border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">
                            <Upload className="h-3.5 w-3.5" />
                            Upload PDF / Notes
                            <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip" className="hidden" disabled={busy} onChange={(e) => void handleFileUpload(lesson.id, "resource", e.target.files?.[0])} />
                          </label>
                        </div>
                      </div>

                      {lesson.resources && lesson.resources.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {lesson.resources.map((res) => (
                            <li key={res.id} className="inline-flex items-center gap-2 border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                              <FileText className="h-3.5 w-3.5 text-emerald-700" />
                              <span>{res.title || res.original_name}</span>
                              <button type="button" disabled={busy} onClick={() => void deleteResource(lesson.id, res.id)} className="text-rose-600 hover:underline">
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  <form onSubmit={(e) => void addLesson(e, section.id)} className="mt-3 grid gap-2 pt-3 sm:grid-cols-[1fr_110px_1fr_auto_auto]">
                    <input
                      value={form.title}
                      onChange={(e) => setLessonForms((prev) => ({ ...prev, [section.id]: { ...form, title: e.target.value } }))}
                      placeholder="New class/lesson title (e.g. Class 1 Recording)"
                      required
                      className="h-9 border border-slate-200 px-2.5 text-xs"
                    />
                    <select
                      value={form.type}
                      onChange={(e) => setLessonForms((prev) => ({ ...prev, [section.id]: { ...form, type: e.target.value } }))}
                      className="h-9 border border-slate-200 bg-white px-2 text-xs"
                    >
                      <option value="video">Video</option>
                      <option value="document">PDF / Doc</option>
                      <option value="text">Text</option>
                    </select>
                    <input
                      value={form.externalUrl}
                      onChange={(e) => setLessonForms((prev) => ({ ...prev, [section.id]: { ...form, externalUrl: e.target.value } }))}
                      placeholder="Optional video URL (https://...)"
                      className="h-9 border border-slate-200 px-2.5 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 px-2 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={form.isPreview}
                        onChange={(e) => setLessonForms((prev) => ({ ...prev, [section.id]: { ...form, isPreview: e.target.checked } }))}
                      />
                      Free preview
                    </label>
                    <button type="submit" disabled={busy} className="inline-flex h-9 items-center gap-1 bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
                      <Plus className="h-3.5 w-3.5" /> Add Class
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
