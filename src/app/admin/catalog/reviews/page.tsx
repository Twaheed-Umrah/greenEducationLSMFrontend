"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Review = {
  id: number;
  course: { id: number; slug: string; title: string };
  user: { id: number; name: string };
  rating: number;
  comment: string;
  reply: string;
  status: "pending" | "published" | "hidden" | "rejected";
  created_at: string;
};

export default function AdminCatalogReviewsPage() {
  const [status, setStatus] = useState("");
  const [rating, setRating] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (rating) query.set("rating", rating);
  if (search.trim()) query.set("search", search.trim());
  query.set("page", String(page));
  const resource = useApiResource<Page<Review> | Review[]>(`/admin/reviews/?${query.toString()}`);
  const reviews = listResults(resource.data ?? []);
  const pageData = resource.data && !Array.isArray(resource.data) ? resource.data : null;

  async function moderate(review: Review, nextStatus: "published" | "hidden") {
    setBusyId(review.id);
    setError("");
    setNotice("");
    try {
      await request<Review>(`/admin/reviews/${review.id}/moderate/`, {
        method: "POST",
        body: { status: nextStatus },
      });
      setNotice(`Review ${nextStatus === "published" ? "published" : "hidden"}.`);
      await resource.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update review status.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Catalog administration</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Review moderation</h1><p className="mt-1 text-slate-600">Search and moderate learner reviews published on course pages.</p></header>
      <section className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3">
        <label className="text-sm font-medium text-slate-700">Search<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 px-3" placeholder="Review text or user email" /></label>
        <label className="text-sm font-medium text-slate-700">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">All statuses</option><option value="pending">Pending</option><option value="published">Published</option><option value="hidden">Hidden</option><option value="rejected">Rejected</option></select></label>
        <label className="text-sm font-medium text-slate-700">Rating<select value={rating} onChange={(event) => { setRating(event.target.value); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">All ratings</option>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select></label>
      </section>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {!resource.loading && !resource.error && reviews.length === 0 && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No reviews match these filters.</p>}
      <section className="space-y-4">{reviews.map((review) => <article key={review.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="font-heading text-lg font-bold text-slate-900">{review.course.title}</p><p className="text-sm text-slate-500">By {review.user.name} · {new Date(review.created_at).toLocaleString()}</p></div><div className="text-right"><p className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700"><Star className="h-4 w-4 fill-current" />{review.rating} / 5</p><p className="mt-1 text-xs capitalize text-slate-500">{review.status}</p></div></div>{review.comment && <p className="whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p>}{review.reply && <p className="border-l-2 border-emerald-300 bg-emerald-50 p-3 text-sm text-slate-700"><strong>Instructor response:</strong> {review.reply}</p>}<div className="flex gap-2">{review.status !== "published" && <button type="button" disabled={busyId === review.id} onClick={() => void moderate(review, "published")} className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyId === review.id ? "Saving..." : "Publish"}</button>}{review.status !== "hidden" && <button type="button" disabled={busyId === review.id} onClick={() => void moderate(review, "hidden")} className="border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50">Hide review</button>}</div></article>)}</section>
      {pageData && (pageData.previous || pageData.next) && <div className="flex items-center justify-between border-t border-slate-200 pt-4"><button type="button" disabled={!pageData.previous || resource.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">Page {page}</span><button type="button" disabled={!pageData.next || resource.loading} onClick={() => setPage((current) => current + 1)} className="border border-slate-300 px-4 py-2 text-sm disabled:opacity-40">Next</button></div>}
    </div>
  );
}
