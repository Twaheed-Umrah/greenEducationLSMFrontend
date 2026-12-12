"use client";

import { useState } from "react";
import { MessageSquareReply, Star } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Review = {
  id: number;
  course: { id: number; slug: string; title: string };
  user: { id: number; name: string };
  rating: number;
  comment: string;
  reply: string;
  status: string;
  created_at: string;
};

type Course = { id: number; title: string };

export default function TeacherReviewsPage() {
  const [courseId, setCourseId] = useState("");
  const [rating, setRating] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const query = new URLSearchParams();
  if (courseId) query.set("course", courseId);
  if (rating) query.set("rating", rating);
  if (status) query.set("status", status);
  query.set("page", String(page));

  const reviewsResource = useApiResource<Page<Review> | Review[]>(`/teacher/reviews/?${query.toString()}`);
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const reviews = listResults(reviewsResource.data ?? []);
  const courses = listResults(coursesResource.data ?? []);
  const pageData = reviewsResource.data && !Array.isArray(reviewsResource.data) ? reviewsResource.data : null;

  async function sendReply(review: Review) {
    const reply = (replyDrafts[review.id] ?? review.reply).trim();
    if (!reply) {
      setActionError("Enter a reply before submitting.");
      return;
    }
    setBusyId(review.id);
    setActionError("");
    setActionNotice("");
    try {
      await request<Review>(`/teacher/reviews/${review.id}/reply/`, { method: "POST", body: { reply } });
      setActionNotice(`Reply saved for "${review.course.title}".`);
      await reviewsResource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to save this reply.");
    } finally {
      setBusyId(null);
    }
  }

  function updateFilter(update: () => void) {
    update();
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Course feedback</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Learner reviews</h1><p className="mt-1 text-slate-600">Review learner feedback and reply as the course instructor.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">Course<select value={courseId} onChange={(event) => updateFilter(() => setCourseId(event.target.value))} className="mt-1 block h-10 w-full border border-slate-200 bg-white px-3"><option value="">All courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Rating<select value={rating} onChange={(event) => updateFilter(() => setRating(event.target.value))} className="mt-1 block h-10 w-full border border-slate-200 bg-white px-3"><option value="">All ratings</option>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select></label>
        <label className="text-sm font-medium text-slate-700">Moderation status<select value={status} onChange={(event) => updateFilter(() => setStatus(event.target.value))} className="mt-1 block h-10 w-full border border-slate-200 bg-white px-3"><option value="">All statuses</option><option value="pending">Pending</option><option value="published">Published</option><option value="rejected">Rejected</option></select></label>
      </section>
      <RequestNotice loading={reviewsResource.loading} error={reviewsResource.error} />
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
      {actionNotice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{actionNotice}</p>}
      {!reviewsResource.loading && !reviewsResource.error && reviews.length === 0 && <div className="border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">No reviews match these filters.</div>}
      <div className="space-y-4">{reviews.map((review) => <article key={review.id} className="space-y-4 border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-heading text-lg font-bold text-slate-900">{review.course.title}</p><p className="mt-1 text-sm text-slate-600">By {review.user.name} · {new Date(review.created_at).toLocaleDateString()}</p></div><div className="text-right"><p className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700"><Star className="h-4 w-4 fill-current" />{review.rating} / 5</p><p className="mt-1 text-xs capitalize text-slate-500">{review.status}</p></div></div>
        {review.comment && <p className="whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p>}
        <label className="block text-sm font-medium text-slate-700">Instructor reply<textarea value={replyDrafts[review.id] ?? review.reply} onChange={(event) => setReplyDrafts((current) => ({ ...current, [review.id]: event.target.value }))} maxLength={2000} rows={3} className="mt-1 w-full border border-slate-200 p-3 text-sm" placeholder="Write a thoughtful response..." /></label>
        <button type="button" disabled={busyId === review.id} onClick={() => void sendReply(review)} className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><MessageSquareReply className="h-4 w-4" />{busyId === review.id ? "Saving..." : review.reply ? "Update reply" : "Reply"}</button>
      </article>)}</div>
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between border-t border-slate-200 pt-4"><button type="button" disabled={!pageData.previous || reviewsResource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm font-medium disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || reviewsResource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm font-medium disabled:opacity-40">Next</button></div>}
    </div>
  );
}
