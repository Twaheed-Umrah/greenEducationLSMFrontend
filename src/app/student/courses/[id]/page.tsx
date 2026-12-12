"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PlayCircle,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Download,
  MessageSquare,
  Bookmark,
  StickyNote,
  Lock,
  ExternalLink,
  Volume2,
  Trash2,
} from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type OutlineLesson = {
  id: number;
  title: string;
  type: string;
  duration_seconds: number;
  is_mandatory: boolean;
  is_preview: boolean;
  completed: boolean;
  position_seconds: number;
  locked: boolean;
  lock: { reason?: string } | null;
  previous_lesson_id: number | null;
  next_lesson_id: number | null;
};

type OutlineSection = {
  id: number;
  title: string;
  description: string;
  lessons: OutlineLesson[];
  progress: { lessons: number; completed: number; percent: string };
};

type OutlineData = {
  course: { id: number; slug: string; title: string; thumbnail: string | null };
  enrollment: {
    id: number;
    status: string;
    display_status: string;
    progress_percent: string;
    completed_at: string | null;
    certificate: { id: number; number: string } | null;
  };
  resume: { lesson_id: number; position_seconds: number } | null;
  sections: OutlineSection[];
};

type LessonContent = {
  id: number;
  title: string;
  type: string;
  duration_seconds: number;
  completion_mode: string;
  text_content?: string;
  external_url?: string;
  embed_code?: string;
  video_url?: string;
  document_url?: string;
  audio_url?: string;
  video_provider_ref?: string;
  subtitles?: { language: string; label: string; url: string }[];
  playback?: { watermark?: { enabled: boolean; text: string } };
  resources: { id: number; title: string; size_bytes: number; name: string; url: string }[];
  section: { id: number; title: string };
  progress: { completed: boolean; watched_seconds: number; position_seconds: number };
  previous_lesson_id: number | null;
  next_lesson_id: number | null;
};

type NoteRow = { id: number; lesson: number; content: string; position_seconds: number; created_at: string };
type BookmarkRow = { id: number; lesson: number; position_seconds: number; label: string };
type DiscussionRow = { id: number; title: string; body: string; author?: { name: string }; reply_count?: number; created_at: string };

export default function CoursePlayerPage() {
  const params = useParams<{ id: string }>();
  const courseId = Number(params?.id);
  const outlineRes = useApiResource<OutlineData>(
    Number.isFinite(courseId) ? `/my-courses/${courseId}/outline/` : null,
  );
  const outline = outlineRes.data;

  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [tab, setTab] = useState<"Overview" | "Resources" | "Notes" | "Q&A">("Overview");
  const [notice, setNotice] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [qaForm, setQaForm] = useState({ title: "", body: "" });
  const videoRef = useRef<HTMLVideoElement>(null);

  const allLessons = useMemo(
    () => outline?.sections.flatMap((s) => s.lessons) ?? [],
    [outline],
  );
  const activeLessonId = useMemo(() => {
    if (selectedLessonId) return selectedLessonId;
    if (outline?.resume?.lesson_id) return outline.resume.lesson_id;
    return allLessons.find((l) => !l.locked)?.id ?? allLessons[0]?.id ?? null;
  }, [selectedLessonId, outline, allLessons]);

  const lessonRes = useApiResource<LessonContent>(
    activeLessonId && Number.isFinite(courseId)
      ? `/my-courses/${courseId}/lessons/${activeLessonId}/`
      : null,
  );
  const lesson = lessonRes.data;
  const lessonLoading = lessonRes.loading;
  const lessonError = lessonRes.error;

  const notesRes = useApiResource<Page<NoteRow> | NoteRow[]>(
    activeLessonId ? `/learn/notes/?lesson=${activeLessonId}` : null,
  );
  const bookmarksRes = useApiResource<Page<BookmarkRow> | BookmarkRow[]>(
    activeLessonId ? `/learn/bookmarks/?lesson=${activeLessonId}` : null,
  );
  const qaRes = useApiResource<Page<DiscussionRow> | DiscussionRow[]>(
    Number.isFinite(courseId) ? `/learn/courses/${courseId}/discussions/` : null,
  );

  const notes = listResults(notesRes.data ?? []);
  const bookmarks = listResults(bookmarksRes.data ?? []);
  const discussions = listResults(qaRes.data ?? []);

  useEffect(() => {
    if (!lesson?.video_url) return;
    const timer = window.setInterval(() => {
      const vid = videoRef.current;
      if (!vid || vid.paused) return;
      void request(`/my-courses/${courseId}/lessons/${lesson.id}/heartbeat/`, {
        method: "POST",
        body: { position_seconds: Math.floor(vid.currentTime), speed: vid.playbackRate || 1 },
      }).catch(() => undefined);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [courseId, lesson]);

  async function markComplete() {
    if (!lesson) return;
    setNotice("");
    try {
      await request(`/my-courses/${courseId}/lessons/${lesson.id}/complete/`, {
        method: "POST",
        body: {},
      });
      setNotice("Lesson marked complete.");
      await Promise.all([outlineRes.reload(), lessonRes.reload()]);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to mark lesson complete.");
    }
  }

  async function addBookmark() {
    if (!lesson) return;
    setNotice("");
    try {
      const pos = Math.floor(videoRef.current?.currentTime ?? 0);
      await request("/learn/bookmarks/", {
        method: "POST",
        body: { lesson: lesson.id, position_seconds: pos, label: lesson.title },
      });
      setNotice("Bookmark saved.");
      await bookmarksRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save bookmark.");
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!lesson || !noteInput.trim()) return;
    try {
      const pos = Math.floor(videoRef.current?.currentTime ?? 0);
      await request("/learn/notes/", {
        method: "POST",
        body: { lesson: lesson.id, content: noteInput.trim(), position_seconds: pos },
      });
      setNoteInput("");
      await notesRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save note.");
    }
  }

  async function deleteNote(noteId: number) {
    await request(`/learn/notes/${noteId}/`, { method: "DELETE" });
    await notesRes.reload();
  }

  async function postQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qaForm.title.trim() || !qaForm.body.trim()) return;
    try {
      await request(`/learn/courses/${courseId}/discussions/`, {
        method: "POST",
        body: { title: qaForm.title.trim(), body: qaForm.body.trim(), lesson: lesson?.id ?? null },
      });
      setQaForm({ title: "", body: "" });
      await qaRes.reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to post question.");
    }
  }

  const completedCount = allLessons.filter((l) => l.completed).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link href="/student/courses" className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800">
          <ChevronLeft className="h-4 w-4" /> Back to My Courses
        </Link>
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-700">{outline?.course.title ?? "Course Player"}</span>
      </div>

      <RequestNotice loading={outlineRes.loading} error={outlineRes.error} />

      {outline && (
        <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-none border border-slate-200 bg-slate-950 shadow-sm">
              {lessonLoading ? (
                <div className="flex aspect-video items-center justify-center text-sm text-slate-300">Loading lesson...</div>
              ) : lessonError ? (
                <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-rose-300">{lessonError}</div>
              ) : lesson?.video_url ? (
                <div className="relative aspect-video bg-black">
                  <video
                    ref={videoRef}
                    key={lesson.id}
                    src={lesson.video_url}
                    controls
                    className="h-full w-full"
                    onLoadedMetadata={() => {
                      if (videoRef.current && lesson.progress.position_seconds > 0) {
                        videoRef.current.currentTime = lesson.progress.position_seconds;
                      }
                    }}
                  >
                    {(lesson.subtitles ?? []).map((sub) => (
                      <track key={sub.language} src={sub.url} kind="subtitles" srcLang={sub.language} label={sub.label} />
                    ))}
                  </video>
                  {lesson.playback?.watermark?.enabled && (
                    <div className="pointer-events-none absolute right-3 top-3 bg-black/40 px-2 py-1 text-[11px] text-white/70">
                      {lesson.playback.watermark.text}
                    </div>
                  )}
                </div>
              ) : lesson?.document_url ? (
                <div className="bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-2 font-medium"><FileText className="h-4 w-4 text-emerald-600" /> Document / PDF Viewer</span>
                    <a href={lesson.document_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                      Open / Download <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <iframe src={lesson.document_url} title={lesson.title} className="h-[520px] w-full" />
                </div>
              ) : lesson?.audio_url ? (
                <div className="flex flex-col items-center justify-center gap-4 bg-slate-900 p-10 text-white">
                  <Volume2 className="h-10 w-10 text-emerald-400" />
                  <p className="text-sm font-medium">{lesson.title}</p>
                  <audio src={lesson.audio_url} controls className="w-full max-w-md" />
                </div>
              ) : lesson?.text_content ? (
                <div className="bg-white p-6 text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: lesson.text_content }} />
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center gap-3 p-8 text-center text-white">
                  <p className="font-heading text-lg font-semibold">{lesson?.title ?? "Select a lesson"}</p>
                  {lesson?.external_url && (
                    <a href={lesson.external_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                      Open Lesson Link <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {lesson?.embed_code && (
                    <pre className="max-w-full overflow-x-auto bg-slate-900 p-4 text-left text-xs text-emerald-200">{lesson.embed_code}</pre>
                  )}
                </div>
              )}
            </div>

            {lesson && (
              <div className="rounded-none border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-heading text-xl font-bold text-slate-900">{lesson.title}</h1>
                    <p className="mt-1 text-sm text-slate-500">{lesson.section.title} · {lesson.type}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => void addBookmark()} className="inline-flex items-center gap-2 rounded-none border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                      <Bookmark className="h-4 w-4" /> Bookmark ({bookmarks.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => void markComplete()}
                      className={`inline-flex items-center gap-2 rounded-none px-3 py-2 text-sm font-medium ${lesson.progress.completed ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}
                    >
                      <CheckCircle2 className="h-4 w-4" /> {lesson.progress.completed ? "Completed" : "Mark Complete"}
                    </button>
                  </div>
                </div>
                {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}

                <div className="mt-5 flex flex-wrap gap-2 border-b border-slate-100 pb-3 text-sm">
                  {(["Overview", "Resources", "Notes", "Q&A"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTab(t)}
                      className={`rounded-none px-4 py-1.5 font-medium ${tab === t ? "bg-emerald-50 text-emerald-700" : "text-slate-600 hover:bg-slate-50"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="mt-4 text-sm text-slate-600">
                  {tab === "Overview" && (
                    <div className="space-y-3">
                      <p>Completion mode: <span className="font-medium text-slate-800">{lesson.completion_mode}</span></p>
                      <div className="flex gap-2">
                        {lesson.previous_lesson_id && (
                          <button type="button" onClick={() => setSelectedLessonId(lesson.previous_lesson_id)} className="border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            ← Previous Lesson
                          </button>
                        )}
                        {lesson.next_lesson_id && (
                          <button type="button" onClick={() => setSelectedLessonId(lesson.next_lesson_id)} className="bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
                            Next Lesson →
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {tab === "Resources" && (
                    <div className="space-y-2">
                      {lesson.resources.length === 0 ? (
                        <p className="text-slate-500">No downloadable attachments for this lesson.</p>
                      ) : (
                        lesson.resources.map((r) => (
                          <a
                            key={r.id}
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between border border-slate-200 bg-slate-50 px-3 py-2 hover:bg-slate-100"
                          >
                            <span className="flex items-center gap-2 font-medium text-slate-800">
                              <FileText className="h-4 w-4 text-emerald-600" />
                              {r.title || r.name}
                            </span>
                            <Download className="h-4 w-4 text-slate-500" />
                          </a>
                        ))
                      )}
                    </div>
                  )}

                  {tab === "Notes" && (
                    <div className="space-y-4">
                      <form onSubmit={addNote} className="flex gap-2">
                        <input
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder="Add a note for this lesson..."
                          className="h-10 flex-1 border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500"
                        />
                        <button type="submit" className="inline-flex items-center gap-1.5 bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">
                          <StickyNote className="h-4 w-4" /> Save
                        </button>
                      </form>
                      <ul className="space-y-2">
                        {notes.map((n) => (
                          <li key={n.id} className="flex items-start justify-between border border-slate-200 p-3">
                            <p className="text-slate-700">{n.content}</p>
                            <button type="button" onClick={() => void deleteNote(n.id)} className="text-slate-400 hover:text-rose-600">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {tab === "Q&A" && (
                    <div className="space-y-4">
                      <form onSubmit={postQuestion} className="space-y-2 border border-slate-200 bg-slate-50 p-3">
                        <input
                          value={qaForm.title}
                          onChange={(e) => setQaForm((p) => ({ ...p, title: e.target.value }))}
                          placeholder="Question title"
                          className="h-9 w-full border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                        />
                        <textarea
                          rows={2}
                          value={qaForm.body}
                          onChange={(e) => setQaForm((p) => ({ ...p, body: e.target.value }))}
                          placeholder="Ask the instructor or peers..."
                          className="w-full border border-slate-200 bg-white p-2 text-sm outline-none focus:border-emerald-500"
                        />
                        <button type="submit" className="inline-flex items-center gap-1.5 bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                          <MessageSquare className="h-3.5 w-3.5" /> Post Question
                        </button>
                      </form>
                      <ul className="space-y-2">
                        {discussions.map((d) => (
                          <li key={d.id} className="border border-slate-200 p-3">
                            <p className="font-semibold text-slate-900">{d.title}</p>
                            <p className="mt-1 text-slate-600">{d.body}</p>
                            <p className="mt-1 text-xs text-slate-400">{d.author?.name ?? "Learner"}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-none border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="font-heading text-sm font-semibold text-slate-900">Course Progress</p>
                <span className="text-xs font-semibold text-emerald-700">{Number(outline.enrollment.progress_percent)}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-none bg-slate-100">
                <div className="h-full rounded-none bg-emerald-500" style={{ width: `${Number(outline.enrollment.progress_percent)}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{completedCount} of {allLessons.length} lessons completed</p>
              {outline.enrollment.certificate && (
                <Link href="/student/certificates" className="mt-3 block text-xs font-semibold text-emerald-700 hover:underline">
                  View Certificate #{outline.enrollment.certificate.number}
                </Link>
              )}
            </div>

            <div className="rounded-none border border-slate-200 bg-white">
              <div className="border-b border-slate-100 p-4">
                <p className="font-heading text-sm font-semibold text-slate-900">Course Content</p>
              </div>
              <div className="max-h-[560px] overflow-y-auto p-2">
                {outline.sections.map((sec) => (
                  <div key={sec.id} className="mb-3">
                    <p className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{sec.title}</p>
                    <ul className="space-y-1">
                      {sec.lessons.map((l) => {
                        const isActive = l.id === activeLessonId;
                        return (
                          <li key={l.id}>
                            <button
                              type="button"
                              disabled={l.locked}
                              onClick={() => setSelectedLessonId(l.id)}
                              className={`flex w-full items-center gap-3 rounded-none px-3 py-2 text-left text-sm ${
                                isActive ? "bg-emerald-50 text-emerald-800" : "hover:bg-slate-50"
                              } disabled:opacity-50`}
                            >
                              <span
                                className={`flex h-5 w-5 flex-none items-center justify-center rounded-none ${
                                  l.completed
                                    ? "bg-emerald-600 text-white"
                                    : isActive
                                      ? "bg-emerald-200 text-emerald-700"
                                      : "bg-slate-100 text-slate-400"
                                }`}
                              >
                                {l.locked ? (
                                  <Lock className="h-3 w-3" />
                                ) : l.completed ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : l.type === "document" ? (
                                  <FileText className="h-3.5 w-3.5" />
                                ) : (
                                  <PlayCircle className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <span className="flex-1 truncate">{l.title}</span>
                              <span className="flex-none text-xs text-slate-400">
                                {Math.ceil(l.duration_seconds / 60)}m
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
