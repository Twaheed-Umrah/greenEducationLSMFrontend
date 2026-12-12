"use client";

import { useState } from "react";
import { CheckCircle, Eye, EyeOff, MessageSquare, Pin, ThumbsUp, Trash2 } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string; status: string };
type Author = { id: number; name: string };
type Reply = {
  id: number;
  body: string;
  author: Author;
  is_answer: boolean;
  is_hidden?: boolean;
  can_edit: boolean;
  can_moderate: boolean;
  created_at: string;
};
type Discussion = {
  id: number;
  course: number;
  title: string;
  body: string;
  author: Author;
  is_pinned: boolean;
  is_resolved: boolean;
  is_hidden?: boolean;
  reply_count: number;
  can_edit: boolean;
  can_moderate: boolean;
  created_at: string;
  replies?: Reply[];
};

export default function TeacherCommunityPage() {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(coursesResource.data ?? []);
  const [courseId, setCourseId] = useState("");
  const [visibility, setVisibility] = useState<"visible" | "hidden">("visible");
  const [page, setPage] = useState(1);
  const [discussionId, setDiscussionId] = useState<number | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const listPath = courseId
    ? `/learn/courses/${courseId}/discussions/?sort=recent${visibility === "hidden" ? "&hidden=true" : ""}&page=${page}`
    : null;
  const listResource = useApiResource<Page<Discussion> | Discussion[]>(listPath, true, Boolean(listPath));
  const detailResource = useApiResource<Discussion>(
    discussionId ? `/learn/discussions/${discussionId}/` : null,
    true,
    Boolean(discussionId),
  );
  const discussions = listResults(listResource.data ?? []);
  const pageInfo = listResource.data && !Array.isArray(listResource.data) ? listResource.data : null;

  async function performAction(label: string, action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(label);
      await Promise.all([listResource.reload(), detailResource.reload()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update the discussion.");
    } finally {
      setBusy(false);
    }
  }

  function toggle(path: string, enabled: boolean) {
    return performAction("Community item updated.", () => request(path, { method: enabled ? "PUT" : "DELETE" }));
  }

  function moderate(path: string, hidden: boolean) {
    return performAction(hidden ? "Content hidden." : "Content restored.", () => request(path, { method: "POST" }));
  }

  async function postReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!discussionId) return;
    await performAction("Reply posted.", async () => {
      await request(`/learn/discussions/${discussionId}/replies/`, {
        method: "POST",
        body: { body: replyBody.trim() },
      });
      setReplyBody("");
    });
  }

  async function editPost(item: Discussion | Reply) {
    const body = window.prompt("Update the post text:", item.body);
    if (body === null || !body.trim()) return;
    const path = "title" in item ? `/learn/discussions/${item.id}/` : `/learn/replies/${item.id}/`;
    const payload = "title" in item ? { title: item.title, body: body.trim() } : { body: body.trim() };
    await performAction("Your post was updated.", () => request(path, { method: "PATCH", body: payload }));
  }

  async function deletePost(item: Discussion | Reply) {
    if (!window.confirm("Delete your post? This cannot be undone.")) return;
    const path = "title" in item ? `/learn/discussions/${item.id}/` : `/learn/replies/${item.id}/`;
    await performAction("Your post was deleted.", () => request(path, { method: "DELETE" }));
    if ("title" in item) setDiscussionId(null);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Teaching · community</p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Course discussions</h1>
        <p className="mt-1 text-slate-600">Respond to learner questions, manage accepted answers, and moderate hidden content.</p>
      </header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Course
          <select
            value={courseId}
            onChange={(event) => { setCourseId(event.target.value); setPage(1); setDiscussionId(null); }}
            className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"
          >
            <option value="">Select a course</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.title} ({course.status})</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Content visibility
          <select
            value={visibility}
            onChange={(event) => { setVisibility(event.target.value as "visible" | "hidden"); setPage(1); setDiscussionId(null); }}
            className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"
          >
            <option value="visible">Visible discussions</option>
            <option value="hidden">Hidden discussions</option>
          </select>
        </label>
      </div>
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      {courseId && (
        <section className="space-y-3">
          <RequestNotice loading={listResource.loading} error={listResource.error} />
          {discussions.map((item) => (
            <article key={item.id} className="flex flex-wrap items-start justify-between gap-4 border border-slate-200 bg-white p-4">
              <button type="button" onClick={() => setDiscussionId(item.id)} className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap gap-2 text-xs">
                  {item.is_pinned && <span className="font-semibold text-amber-700">Pinned</span>}
                  {item.is_resolved && <span className="font-semibold text-blue-700">Resolved</span>}
                  {item.is_hidden && <span className="font-semibold text-rose-700">Hidden</span>}
                </div>
                <h2 className="mt-1 font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.body}</p>
                <p className="mt-2 text-xs text-slate-500">{item.author.name} · {item.reply_count} replies · {new Date(item.created_at).toLocaleString()}</p>
              </button>
              <button type="button" onClick={() => setDiscussionId(item.id)} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-blue-700">
                <MessageSquare className="h-4 w-4" /> Open
              </button>
            </article>
          ))}
          {!listResource.loading && !listResource.error && discussions.length === 0 && (
            <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No {visibility} discussions found for this course.</p>
          )}
          {pageInfo && (pageInfo.previous || pageInfo.next) && (
            <div className="flex items-center justify-between border border-slate-200 bg-white p-3">
              <button type="button" disabled={!pageInfo.previous || listResource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button>
              <span className="text-sm text-slate-500">{pageInfo.count} discussions · page {page}</span>
              <button type="button" disabled={!pageInfo.next || listResource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </section>
      )}
      {discussionId && (
        <div role="dialog" aria-modal="true" aria-label="Discussion details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-heading text-xl font-bold text-slate-900">{detailResource.data?.title ?? "Discussion"}</h2><p className="text-sm text-slate-500">{detailResource.data?.author.name}</p></div>
              <button type="button" onClick={() => setDiscussionId(null)} className="border border-slate-300 px-3 py-1 text-sm">Close</button>
            </div>
            <RequestNotice loading={detailResource.loading} error={detailResource.error} />
            {detailResource.data && (
              <>
                <p className="whitespace-pre-wrap text-sm text-slate-700">{detailResource.data.body}</p>
                {detailResource.data.can_moderate && <div className="flex flex-wrap gap-2 border-y border-slate-100 py-3">
                  <button type="button" disabled={busy} onClick={() => void toggle(`/learn/discussions/${discussionId}/pin/`, !detailResource.data?.is_pinned)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs"><Pin className="h-3.5 w-3.5" />{detailResource.data.is_pinned ? "Unpin" : "Pin"}</button>
                  <button type="button" disabled={busy} onClick={() => void toggle(`/learn/discussions/${discussionId}/resolve/`, !detailResource.data?.is_resolved)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs"><CheckCircle className="h-3.5 w-3.5" />{detailResource.data.is_resolved ? "Reopen" : "Mark resolved"}</button>
                  <button type="button" disabled={busy} onClick={() => void moderate(`/learn/discussions/${discussionId}/${detailResource.data?.is_hidden ? "restore" : "hide"}/`, !detailResource.data?.is_hidden)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-1.5 text-xs text-rose-700">{detailResource.data.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}{detailResource.data.is_hidden ? "Restore discussion" : "Hide discussion"}</button>
                </div>}
                {detailResource.data.can_edit && <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void editPost(detailResource.data!)} className="border border-slate-300 px-3 py-1.5 text-xs">Edit your discussion</button><button type="button" disabled={busy} onClick={() => void deletePost(detailResource.data!)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-1.5 text-xs text-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete your discussion</button></div>}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <h3 className="font-semibold text-slate-900">Replies</h3>
                  {(detailResource.data.replies ?? []).map((reply) => (
                    <article key={reply.id} className="space-y-2 border-l-2 border-blue-200 pl-4">
                      <p className="text-xs font-semibold text-slate-500">{reply.author.name} · {new Date(reply.created_at).toLocaleString()} {reply.is_answer && "· Accepted answer"} {reply.is_hidden && "· Hidden"}</p>
                      <p className="whitespace-pre-wrap text-sm text-slate-700">{reply.body}</p>
                      {reply.can_moderate && <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busy} onClick={() => void toggle(`/learn/replies/${reply.id}/answer/`, !reply.is_answer)} className="border border-slate-300 px-3 py-1 text-xs">{reply.is_answer ? "Unmark answer" : "Mark as answer"}</button>
                        <button type="button" disabled={busy} onClick={() => void moderate(`/learn/replies/${reply.id}/${reply.is_hidden ? "restore" : "hide"}/`, !reply.is_hidden)} className="border border-rose-200 px-3 py-1 text-xs text-rose-700">{reply.is_hidden ? "Restore reply" : "Hide reply"}</button>
                      </div>}
                      {reply.can_edit && <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void editPost(reply)} className="border border-slate-300 px-3 py-1 text-xs">Edit</button><button type="button" disabled={busy} onClick={() => void deletePost(reply)} className="border border-rose-200 px-3 py-1 text-xs text-rose-700">Delete</button></div>}
                    </article>
                  ))}
                  {(detailResource.data.replies ?? []).length === 0 && <p className="text-sm text-slate-500">No replies yet.</p>}
                </div>
                <form onSubmit={postReply} className="space-y-2 border-t border-slate-100 pt-4">
                  <label className="block text-sm font-medium text-slate-700">Reply<textarea required maxLength={5000} rows={3} value={replyBody} onChange={(event) => setReplyBody(event.target.value)} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
                  <button type="submit" disabled={busy || !replyBody.trim()} className="bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Post reply"}</button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
