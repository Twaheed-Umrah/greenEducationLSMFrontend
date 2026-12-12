"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, Send, Upload, Plus, Video, FileText, Trash2, CheckCircle2, ArrowUp, ArrowDown, MoveRight } from "lucide-react";
import { request, resolveMediaUrl } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type CategoryNode = { id: number; name: string; slug: string; children?: CategoryNode[] };
type SectionRow = { id: number; title: string; description: string; position: number; lessons_count: number };
type LessonRow = {
  id: number;
  section: number;
  title: string;
  type: string;
  duration_seconds: number;
  is_preview: boolean;
  has_video: boolean;
  has_document: boolean;
  has_audio: boolean;
  resources: { id: number; title: string; name: string; size_bytes: number }[];
};
type CourseDetail = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  category: number | null;
  level: string;
  language: string;
  price: string;
  status: string;
  thumbnail: string | null;
  promo_video: string | null;
};

function flattenCategories(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((n) => [n, ...flattenCategories(n.children ?? [])]);
}

function CourseBuilderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = Number(searchParams.get("id") ?? "");
  const [courseId, setCourseId] = useState<number | null>(Number.isFinite(initialId) && initialId > 0 ? initialId : null);

  const catRes = useApiResource<CategoryNode[]>("/categories/", false);
  const categories = flattenCategories(catRes.data ?? []);

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    category: "",
    level: "beginner",
    language: "English",
    price: "0",
    description: "",
  });
  const [courseMeta, setCourseMeta] = useState<CourseDetail | null>(null);
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [lessonsBySection, setLessonsBySection] = useState<Record<number, LessonRow[]>>({});
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [lessonForms, setLessonForms] = useState<Record<number, { title: string; type: string; text_content: string; is_preview: boolean }>>({});
  const [moveTargets, setMoveTargets] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadCurriculum(cid: number) {
    const [detail, secs] = await Promise.all([
      request<CourseDetail>(`/teacher/courses/${cid}/`),
      request<SectionRow[]>(`/teacher/courses/${cid}/sections/`),
    ]);
    setCourseMeta(detail);
    setForm({
      title: detail.title,
      subtitle: detail.subtitle ?? "",
      category: detail.category ? String(detail.category) : "",
      level: detail.level || "beginner",
      language: detail.language || "English",
      price: String(detail.price ?? "0"),
      description: detail.description ?? "",
    });
    setSections(secs);
    const lessonPairs = await Promise.all(
      secs.map(async (s) => [s.id, await request<LessonRow[]>(`/teacher/sections/${s.id}/lessons/`)] as const),
    );
    setLessonsBySection(Object.fromEntries(lessonPairs));
  }

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    Promise.resolve()
      .then(() => Promise.all([
        request<CourseDetail>(`/teacher/courses/${courseId}/`),
        request<SectionRow[]>(`/teacher/courses/${courseId}/sections/`),
      ]))
      .then(async ([detail, secs]) => {
        if (!active) return;
        setCourseMeta(detail);
        setForm({
          title: detail.title,
          subtitle: detail.subtitle ?? "",
          category: detail.category ? String(detail.category) : "",
          level: detail.level || "beginner",
          language: detail.language || "English",
          price: String(detail.price ?? "0"),
          description: detail.description ?? "",
        });
        setSections(secs);
        const lessonPairs = await Promise.all(
          secs.map(async (s) => [s.id, await request<LessonRow[]>(`/teacher/sections/${s.id}/lessons/`)] as const),
        );
        if (active) setLessonsBySection(Object.fromEntries(lessonPairs));
      })
      .catch((err) => {
        if (active) setNotice(err instanceof Error ? err.message : "Unable to load course.");
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  async function saveCourse(submitAfter = false) {
    setNotice("");
    setBusy(true);
    try {
      const payload = {
        title: form.title,
        subtitle: form.subtitle,
        category: form.category ? Number(form.category) : null,
        level: form.level,
        language: form.language,
        price: form.price || "0",
        description: form.description,
      };
      let cid = courseId;
      if (!cid) {
        const created = await request<CourseDetail>("/teacher/courses/", { method: "POST", body: payload });
        cid = created.id;
        setCourseId(cid);
        router.replace(`/teacher/courses/create?id=${cid}`);
      } else {
        await request<CourseDetail>(`/teacher/courses/${cid}/`, { method: "PATCH", body: payload });
      }
      if (submitAfter && cid) {
        await request(`/teacher/courses/${cid}/actions/submit/`, { method: "POST", body: {} });
        setNotice("Course saved and submitted for admin review.");
      } else {
        setNotice("Course draft saved.");
      }
      if (cid) await loadCurriculum(cid);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save course.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadCourseMedia(kind: "thumbnail" | "promo_video", file?: File) {
    if (!courseId || !file) return;
    setNotice("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      await request(`/teacher/courses/${courseId}/media/`, { method: "POST", body: fd });
      setNotice(`${kind === "thumbnail" ? "Thumbnail" : "Promo video"} uploaded.`);
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function addSection(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !newSectionTitle.trim()) return;
    setNotice("");
    try {
      await request(`/teacher/courses/${courseId}/sections/`, {
        method: "POST",
        body: { title: newSectionTitle.trim() },
      });
      setNewSectionTitle("");
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to add section.");
    }
  }

  async function deleteSection(sectionId: number) {
    if (!courseId) return;
    if (!window.confirm("Delete this section and its lessons? Sections with learner progress may be hidden instead.")) return;
    setNotice("");
    setBusy(true);
    try {
      await request(`/teacher/sections/${sectionId}/`, { method: "DELETE" });
      setNotice("Section deleted or hidden.");
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to delete section.");
    } finally {
      setBusy(false);
    }
  }

  async function reorderSections(sectionIndex: number, direction: -1 | 1) {
    if (!courseId) return;
    const targetIndex = sectionIndex + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const reordered = [...sections];
    [reordered[sectionIndex], reordered[targetIndex]] = [reordered[targetIndex], reordered[sectionIndex]];
    setBusy(true);
    setNotice("");
    try {
      await request(`/teacher/courses/${courseId}/sections/reorder/`, {
        method: "POST",
        body: { ids: reordered.map((section) => section.id) },
      });
      await loadCurriculum(courseId);
      setNotice("Section order updated.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to reorder sections.");
    } finally {
      setBusy(false);
    }
  }

  async function reorderLessons(sectionId: number, lessonIndex: number, direction: -1 | 1) {
    if (!courseId) return;
    const currentLessons = lessonsBySection[sectionId] ?? [];
    const targetIndex = lessonIndex + direction;
    if (targetIndex < 0 || targetIndex >= currentLessons.length) return;
    const reordered = [...currentLessons];
    [reordered[lessonIndex], reordered[targetIndex]] = [reordered[targetIndex], reordered[lessonIndex]];
    setBusy(true);
    setNotice("");
    try {
      await request(`/teacher/sections/${sectionId}/lessons/reorder/`, {
        method: "POST",
        body: { ids: reordered.map((lesson) => lesson.id) },
      });
      await loadCurriculum(courseId);
      setNotice("Lesson order updated.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to reorder lessons.");
    } finally {
      setBusy(false);
    }
  }

  async function moveLesson(lessonId: number, targetSectionId: number) {
    if (!courseId || !sections.some((section) => section.id === targetSectionId)) return;
    setBusy(true);
    setNotice("");
    try {
      await request(`/teacher/lessons/${lessonId}/move/`, {
        method: "POST",
        body: { section: targetSectionId, position: (lessonsBySection[targetSectionId] ?? []).length },
      });
      await loadCurriculum(courseId);
      setNotice("Lesson moved to the selected section.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to move lesson.");
    } finally {
      setBusy(false);
    }
  }

  async function addLesson(sectionId: number) {
    if (!courseId) return;
    const draft = lessonForms[sectionId] ?? { title: "", type: "video", text_content: "", is_preview: false };
    if (!draft.title.trim()) return;
    setNotice("");
    try {
      await request("/teacher/lessons/", {
        method: "POST",
        body: {
          section: sectionId,
          title: draft.title.trim(),
          type: draft.type,
          text_content: draft.text_content,
          is_preview: draft.is_preview,
        },
      });
      setLessonForms((prev) => ({ ...prev, [sectionId]: { title: "", type: "video", text_content: "", is_preview: false } }));
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to add lesson.");
    }
  }

  async function uploadLessonMedia(lessonId: number, kind: "video" | "document" | "resource", file?: File) {
    if (!courseId || !file) return;
    setNotice("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      if (kind === "resource") fd.append("title", file.name);
      await request(`/teacher/lessons/${lessonId}/upload/`, { method: "POST", body: fd });
      setNotice(`Uploaded ${file.name} (${kind}).`);
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to upload lesson file.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteLesson(lessonId: number) {
    if (!courseId) return;
    if (!window.confirm("Delete this lesson? Lessons with learner progress will be hidden to preserve learning history.")) return;
    setBusy(true);
    setNotice("");
    try {
      const result = await request<{ result: string }>(`/teacher/lessons/${lessonId}/`, { method: "DELETE" });
      setNotice(result.result === "hidden" ? "Lesson hidden because learners have progress; learning history is preserved." : "Lesson deleted.");
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to delete lesson.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteLessonResource(lessonId: number, resourceId: number) {
    if (!courseId || !window.confirm("Remove this lesson resource?")) return;
    setBusy(true);
    setNotice("");
    try {
      await request<void>(`/teacher/lessons/${lessonId}/resources/${resourceId}/`, { method: "DELETE" });
      setNotice("Lesson resource removed.");
      await loadCurriculum(courseId);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to remove lesson resource.");
    } finally {
      setBusy(false);
    }
  }

  const thumbUrl = resolveMediaUrl(courseMeta?.thumbnail);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">{courseId ? "Edit Course" : "Create Course"}</h1>
          <p className="mt-1 text-slate-600">Build your course curriculum, upload videos/PDFs/thumbnails, and submit for approval.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => void saveCourse(false)} className="inline-flex items-center gap-2 rounded-none border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button type="button" disabled={busy || !courseId} onClick={() => void saveCourse(true)} className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            <Send className="h-4 w-4" /> Submit for Review
          </button>
        </div>
      </div>

      {notice && <p role="status" className="border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}
      <RequestNotice loading={catRes.loading} error={catRes.error} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Course Information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Course Title</label>
                <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. AutoCAD Masterclass" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Subtitle</label>
                <input value={form.subtitle} onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))} placeholder="Short compelling description" className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-blue-500">
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Level</label>
                <select value={form.level} onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))} className="h-11 w-full rounded-none border border-slate-200 px-3 text-sm outline-none focus:border-blue-500">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="all">All Levels</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Language</label>
                <input value={form.language} onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))} className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Price (INR ₹)</label>
                <input type="number" min="0" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="h-11 w-full rounded-none border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
                <textarea rows={4} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Describe what students will learn..." className="w-full rounded-none border border-slate-200 p-3 text-sm outline-none focus:border-blue-500" />
              </div>
            </div>
          </section>

          <section className="rounded-none border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Curriculum Builder & PDF / Video Uploads</h2>
            {!courseId ? (
              <p className="mt-2 text-sm text-slate-500">Save the course draft first to add sections, lessons, videos, and PDFs.</p>
            ) : (
              <>
                <form onSubmit={addSection} className="mt-4 flex gap-2">
                  <input value={newSectionTitle} onChange={(e) => setNewSectionTitle(e.target.value)} placeholder="New section title..." className="h-10 flex-1 border border-slate-200 px-3 text-sm outline-none focus:border-blue-500" />
                  <button type="submit" className="inline-flex items-center gap-1.5 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">
                    <Plus className="h-4 w-4" /> Add Section
                  </button>
                </form>

                <div className="mt-4 space-y-4">
                  {sections.map((sec, sectionIndex) => {
                    const draft = lessonForms[sec.id] ?? { title: "", type: "video", text_content: "", is_preview: false };
                    const lessons = lessonsBySection[sec.id] ?? [];
                    return (
                      <div key={sec.id} className="border border-slate-200">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
                          <span className="font-medium text-slate-900">{sec.title}</span>
                          <div className="flex items-center gap-1">
                            <button type="button" aria-label="Move section up" title="Move section up" disabled={busy || sectionIndex === 0} onClick={() => void reorderSections(sectionIndex, -1)} className="p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
                            <button type="button" aria-label="Move section down" title="Move section down" disabled={busy || sectionIndex === sections.length - 1} onClick={() => void reorderSections(sectionIndex, 1)} className="p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-40"><ArrowDown className="h-4 w-4" /></button>
                            <button type="button" disabled={busy} onClick={() => void deleteSection(sec.id)} className="px-2 py-1 text-xs text-rose-600 hover:underline disabled:opacity-50">Delete Section</button>
                          </div>
                        </div>
                        <ul className="divide-y divide-slate-100">
                          {lessons.map((l, lessonIndex) => (
                            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                              <div>
                                <p className="font-medium text-slate-800">{l.title} <span className="ml-1 text-xs uppercase text-slate-400">({l.type})</span></p>
                                <p className="text-xs text-slate-500">
                                  {l.has_video ? "Video uploaded · " : ""}
                                  {l.has_document ? "PDF/Doc uploaded · " : ""}
                                  {l.has_audio ? "Audio uploaded · " : ""}
                                  {l.resources.length ? `${l.resources.length} resource(s)` : ""}
                                </p>
                                {l.resources.length > 0 && <ul className="mt-1 space-y-1">{l.resources.map((resource) => <li key={resource.id} className="flex items-center gap-2 text-xs text-slate-500"><span>{resource.title} ({Math.ceil(resource.size_bytes / 1024)} KB)</span><button type="button" disabled={busy} onClick={() => void deleteLessonResource(l.id, resource.id)} className="text-rose-700 hover:underline disabled:opacity-50">Remove</button></li>)}</ul>}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <button type="button" aria-label="Move lesson up" title="Move lesson up" disabled={busy || lessonIndex === 0} onClick={() => void reorderLessons(sec.id, lessonIndex, -1)} className="border border-slate-200 p-1 text-slate-600 disabled:opacity-40"><ArrowUp className="h-3.5 w-3.5" /></button>
                                <button type="button" aria-label="Move lesson down" title="Move lesson down" disabled={busy || lessonIndex === lessons.length - 1} onClick={() => void reorderLessons(sec.id, lessonIndex, 1)} className="border border-slate-200 p-1 text-slate-600 disabled:opacity-40"><ArrowDown className="h-3.5 w-3.5" /></button>
                                <label className="cursor-pointer border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50">
                                  <Video className="mr-1 inline h-3.5 w-3.5" /> Video
                                  <input type="file" accept="video/*" className="hidden" onChange={(e) => { void uploadLessonMedia(l.id, "video", e.target.files?.[0]); e.currentTarget.value = ""; }} />
                                </label>
                                <label className="cursor-pointer border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50">
                                  <FileText className="mr-1 inline h-3.5 w-3.5" /> PDF/Doc
                                  <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx" className="hidden" onChange={(e) => { void uploadLessonMedia(l.id, "document", e.target.files?.[0]); e.currentTarget.value = ""; }} />
                                </label>
                                <label className="cursor-pointer border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50">
                                  <Upload className="mr-1 inline h-3.5 w-3.5" /> Resource
                                  <input type="file" className="hidden" onChange={(e) => { void uploadLessonMedia(l.id, "resource", e.target.files?.[0]); e.currentTarget.value = ""; }} />
                                </label>
                                <select aria-label={`Move ${l.title} to another section`} value={moveTargets[l.id] ?? sec.id} onChange={(event) => setMoveTargets((previous) => ({ ...previous, [l.id]: Number(event.target.value) }))} className="h-8 border border-slate-200 bg-white px-2 text-xs">
                                  {sections.map((section) => <option key={section.id} value={section.id}>{section.title}</option>)}
                                </select>
                                <button type="button" disabled={busy || (moveTargets[l.id] ?? sec.id) === sec.id} onClick={() => void moveLesson(l.id, moveTargets[l.id] ?? sec.id)} className="inline-flex items-center gap-1 border border-slate-200 px-2 py-1 text-slate-600 disabled:opacity-40"><MoveRight className="h-3.5 w-3.5" />Move</button>
                                <button type="button" disabled={busy} onClick={() => void deleteLesson(l.id)} className="p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                        <div className="grid gap-2 border-t border-slate-100 bg-slate-50/50 p-3 sm:grid-cols-[1fr_130px_auto]">
                          <input
                            value={draft.title}
                            onChange={(e) => setLessonForms((p) => ({ ...p, [sec.id]: { ...draft, title: e.target.value } }))}
                            placeholder="New lesson title..."
                            className="h-9 border border-slate-200 bg-white px-3 text-sm"
                          />
                          <select
                            value={draft.type}
                            onChange={(e) => setLessonForms((p) => ({ ...p, [sec.id]: { ...draft, type: e.target.value } }))}
                            className="h-9 border border-slate-200 bg-white px-2 text-sm"
                          >
                            <option value="video">Video</option>
                            <option value="document">PDF / Doc</option>
                            <option value="text">Text</option>
                            <option value="audio">Audio</option>
                          </select>
                          <button type="button" onClick={() => void addLesson(sec.id)} className="h-9 bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800">
                            + Add Lesson
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-none border border-slate-200 bg-white p-5">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Course Thumbnail</h3>
            {thumbUrl && <img src={thumbUrl} alt="Thumbnail" className="mt-3 h-36 w-full object-cover" />}
            <label className={`mt-3 flex h-28 cursor-pointer flex-col items-center justify-center rounded-none border-2 border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500 hover:border-blue-400 ${!courseId ? "pointer-events-none opacity-50" : ""}`}>
              <Upload className="mb-1 h-5 w-5" />
              <span>{courseId ? "Upload thumbnail" : "Save draft first"}</span>
              <input type="file" accept="image/*" disabled={!courseId} className="hidden" onChange={(e) => void uploadCourseMedia("thumbnail", e.target.files?.[0])} />
            </label>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-5">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Promo Video</h3>
            <label className={`mt-3 flex h-28 cursor-pointer flex-col items-center justify-center rounded-none border-2 border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500 hover:border-blue-400 ${!courseId ? "pointer-events-none opacity-50" : ""}`}>
              <Video className="mb-1 h-5 w-5" />
              <span>{courseId ? "Upload promo video" : "Save draft first"}</span>
              <input type="file" accept="video/*" disabled={!courseId} className="hidden" onChange={(e) => void uploadCourseMedia("promo_video", e.target.files?.[0])} />
            </label>
          </div>
          <div className="rounded-none border border-slate-200 bg-white p-5 text-sm">
            <h3 className="font-heading text-sm font-semibold text-slate-900">Status</h3>
            <p className="mt-2 inline-flex items-center gap-1.5 text-slate-700 capitalize">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              {courseMeta?.status?.replaceAll("_", " ") ?? "new draft"}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CreateCoursePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading course builder...</div>}>
      <CourseBuilderInner />
    </Suspense>
  );
}
