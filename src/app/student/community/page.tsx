"use client";

import { useState } from "react";
import { Flag, MessageSquare, ThumbsUp, Search, Plus, X } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type MyCourse = { enrollment_id: number; course: { id: number; title: string }; status: string };
type Author = { id: number; name: string };
type Reply = { id: number; body: string; author: Author; upvote_count: number; has_upvoted: boolean; created_at: string };
type Discussion = {
  id: number;
  course: number;
  title: string;
  body: string;
  author: Author;
  is_pinned: boolean;
  is_resolved: boolean;
  upvote_count: number;
  reply_count: number;
  has_upvoted: boolean;
  created_at: string;
};
type DiscussionDetail = Discussion & { replies: Reply[] };
type ReportTarget = { type: "discussion" | "reply"; id: number };
const reportReasons = ["spam", "abuse", "off_topic", "other"] as const;

export default function CommunityPage() {
  const courseResource = useApiResource<Page<MyCourse> | MyCourse[]>("/my-courses/");
  const courses = listResults(courseResource.data ?? []);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [selectedDiscussionId, setSelectedDiscussionId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [reportReason, setReportReason] = useState<(typeof reportReasons)[number]>("other");
  const [reportDetails, setReportDetails] = useState("");
  const course = courses.find((item) => String(item.course.id) === selectedCourseId) ?? courses[0];
  const query = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
  const discussionsResource = useApiResource<Page<Discussion> | Discussion[]>(
    course ? `/learn/courses/${course.course.id}/discussions/${query}` : "",
    true,
    Boolean(course),
  );
  const detailResource = useApiResource<DiscussionDetail>(
    selectedDiscussionId ? `/learn/discussions/${selectedDiscussionId}/` : "",
    true,
    Boolean(selectedDiscussionId),
  );
  const discussions = listResults(discussionsResource.data ?? []);

  async function createDiscussion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!course) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/learn/courses/${course.course.id}/discussions/`, {
        method: "POST",
        body: { title: title.trim(), body: body.trim() },
      });
      setTitle("");
      setBody("");
      setNewOpen(false);
      setActionMessage("Discussion posted.");
      await discussionsResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to post this discussion.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleUpvote(discussion: Discussion) {
    setActionError("");
    try {
      await request(`/learn/discussions/${discussion.id}/upvote/`, { method: discussion.has_upvoted ? "DELETE" : "PUT" });
      await discussionsResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to update your vote.");
    }
  }

  async function postReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDiscussionId) return;
    setBusy(true);
    setActionError("");
    try {
      await request(`/learn/discussions/${selectedDiscussionId}/replies/`, {
        method: "POST",
        body: { body: reply.trim() },
      });
      setReply("");
      await Promise.all([detailResource.reload(), discussionsResource.reload()]);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to post your reply.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleReplyUpvote(item: Reply) {
    if (!selectedDiscussionId) return;
    setActionError("");
    try {
      await request(`/learn/replies/${item.id}/upvote/`, { method: item.has_upvoted ? "DELETE" : "PUT" });
      await detailResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to update your vote.");
    }
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reportTarget) return;
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await request(`/learn/${reportTarget.type === "discussion" ? "discussions" : "replies"}/${reportTarget.id}/report/`, {
        method: "POST",
        body: { reason: reportReason, details: reportDetails.trim() },
      });
      setReportTarget(null);
      setReportDetails("");
      setActionMessage("Report submitted for course staff review.");
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to submit your report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-2xl font-bold text-slate-900">Community &amp; Q&amp;A</h1><p className="mt-1 text-slate-600">Ask questions, share projects, and learn together with peers and instructors.</p></div>
        <button type="button" disabled={!course} onClick={() => setNewOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><Plus className="h-4 w-4" /> New Discussion</button>
      </div>
      <RequestNotice loading={courseResource.loading} error={courseResource.error} />
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {actionMessage && <p role="status" className="text-sm text-emerald-700">{actionMessage}</p>}
      {courses.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search discussions..." className="h-10 w-full rounded-none border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-emerald-500" /></div>
          <select value={course?.course.id ?? ""} onChange={(event) => { setSelectedCourseId(event.target.value); setSelectedDiscussionId(null); }} aria-label="Select course discussions" className="h-10 rounded-none border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none">{courses.map((item) => <option key={item.course.id} value={item.course.id}>{item.course.title}</option>)}</select>
        </div>
      )}
      {!courseResource.loading && courses.length === 0 && <p className="text-sm text-slate-500">Join a course to access its learner discussions.</p>}

      {newOpen && course && (
        <form onSubmit={createDiscussion} className="space-y-3 rounded-none border border-slate-200 bg-white p-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Start a discussion in {course.course.title}</h2>
          <label className="block text-sm font-medium text-slate-700">Title<input required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-10 w-full rounded-none border border-slate-200 px-3 text-sm" /></label>
          <label className="block text-sm font-medium text-slate-700">Question or post<textarea required maxLength={5000} rows={4} value={body} onChange={(event) => setBody(event.target.value)} className="mt-1 w-full rounded-none border border-slate-200 p-3 text-sm" /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setNewOpen(false)} className="rounded-none border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy} className="rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Posting..." : "Post discussion"}</button></div>
        </form>
      )}

      <RequestNotice loading={discussionsResource.loading} error={discussionsResource.error} />
      <div className="space-y-3">
        {discussions.map((discussion) => (
          <article key={discussion.id} className="rounded-none border border-slate-200 bg-white p-5 hover:border-emerald-200">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <button type="button" onClick={() => setSelectedDiscussionId(discussion.id)} className="text-left">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-none bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">{course?.course.title}</span>
                  {discussion.is_pinned && <span className="rounded-none bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">Pinned</span>}
                  {discussion.is_resolved && <span className="rounded-none bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">Answered</span>}
                </div>
                <h2 className="mt-2 font-heading text-base font-semibold text-slate-900">{discussion.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{discussion.body}</p>
                <p className="mt-1 text-xs text-slate-500">Posted by {discussion.author.name} · {new Date(discussion.created_at).toLocaleString()}</p>
              </button>
              <button type="button" aria-label={discussion.has_upvoted ? "Remove upvote" : "Upvote discussion"} onClick={() => toggleUpvote(discussion)} className={`inline-flex items-center gap-1 rounded-none px-2 py-1 text-sm ${discussion.has_upvoted ? "bg-emerald-50 text-emerald-700" : "text-slate-500 hover:bg-slate-50"}`}><ThumbsUp className="h-4 w-4" />{discussion.upvote_count}</button>
            </div>
            <button type="button" onClick={() => setSelectedDiscussionId(discussion.id)} className="mt-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-emerald-700"><MessageSquare className="h-4 w-4" /> {discussion.reply_count} replies · Open discussion</button>
          </article>
        ))}
        {!discussionsResource.loading && !discussionsResource.error && course && discussions.length === 0 && <p className="text-sm text-slate-500">No discussions match your search.</p>}
      </div>

      {selectedDiscussionId && (
        <div role="dialog" aria-modal="true" aria-label="Discussion details" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-none bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-heading text-lg font-bold text-slate-900">{detailResource.data?.title ?? "Discussion"}</h2><p className="text-sm text-slate-500">{detailResource.data?.author.name}</p></div><button type="button" onClick={() => setSelectedDiscussionId(null)} aria-label="Close discussion" className="rounded-none p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
            <div className="mt-4"><RequestNotice loading={detailResource.loading} error={detailResource.error} /></div>
            {detailResource.data && <><p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{detailResource.data.body}</p><button type="button" onClick={() => { setReportTarget({ type: "discussion", id: detailResource.data!.id }); setReportReason("other"); setReportDetails(""); }} className="mt-3 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-700"><Flag className="h-3.5 w-3.5" />Report discussion</button><div className="mt-5 space-y-3">{detailResource.data.replies.map((item) => <article key={item.id} className="border-l-2 border-emerald-200 pl-4"><p className="text-xs font-semibold text-slate-500">{item.author.name} · {new Date(item.created_at).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{item.body}</p><div className="flex items-center gap-4"><button type="button" onClick={() => toggleReplyUpvote(item)} className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />{item.upvote_count}</button><button type="button" onClick={() => { setReportTarget({ type: "reply", id: item.id }); setReportReason("other"); setReportDetails(""); }} className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-700"><Flag className="h-3.5 w-3.5" />Report reply</button></div></article>)}{detailResource.data.replies.length === 0 && <p className="text-sm text-slate-500">No replies yet.</p>}</div>
              {reportTarget && <form onSubmit={submitReport} className="mt-4 space-y-3 border border-rose-100 bg-rose-50/50 p-4"><h3 className="text-sm font-semibold text-slate-900">Report {reportTarget.type}</h3><label className="block text-xs font-medium text-slate-700">Reason<select value={reportReason} onChange={(event) => setReportReason(event.target.value as (typeof reportReasons)[number])} className="mt-1 h-9 w-full border border-slate-200 bg-white px-2 text-sm">{reportReasons.map((reason) => <option key={reason} value={reason}>{reason.replaceAll("_", " ")}</option>)}</select></label><label className="block text-xs font-medium text-slate-700">Additional details (optional)<textarea maxLength={500} rows={2} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} className="mt-1 w-full border border-slate-200 bg-white p-2 text-sm" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setReportTarget(null)} className="border border-slate-300 px-3 py-1.5 text-xs">Cancel</button><button type="submit" disabled={busy} className="bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Submitting..." : "Submit report"}</button></div></form>}
              <form onSubmit={postReply} className="mt-5 border-t border-slate-100 pt-4"><label className="block text-sm font-medium text-slate-700">Your reply<textarea required maxLength={5000} rows={3} value={reply} onChange={(event) => setReply(event.target.value)} className="mt-1 w-full rounded-none border border-slate-200 p-3 text-sm" /></label><button disabled={busy} className="mt-3 rounded-none bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Posting..." : "Post reply"}</button></form>
            </>}
          </section>
        </div>
      )}
    </div>
  );
}
