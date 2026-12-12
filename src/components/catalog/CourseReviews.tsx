"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Trash2 } from "lucide-react";
import { ApiError, listResults, request, type Page } from "@/lib/api";
import { useAuth } from "@/lib/AuthProvider";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Review = {
  id: number;
  course: { id: number; slug: string; title: string };
  user: { id: number; name: string };
  rating: number;
  comment: string;
  reply: string;
  replied_at: string | null;
  status: string;
  created_at: string;
};

export function CourseReviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const reviewsResource = useApiResource<Page<Review> | Review[]>(`/courses/${encodeURIComponent(slug)}/reviews/`, false);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [myReviewLoading, setMyReviewLoading] = useState(Boolean(user));
  const [myReviewError, setMyReviewError] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const reviews = listResults(reviewsResource.data ?? []);

  useEffect(() => {
    let active = true;
    if (!user) {
      Promise.resolve().then(() => {
        if (!active) return;
        setMyReview(null);
        setMyReviewLoading(false);
        setMyReviewError("");
      });
      return () => {
        active = false;
      };
    }
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setMyReviewLoading(true);
        setMyReviewError("");
        return request<Review>(`/courses/${encodeURIComponent(slug)}/my-review/`);
      })
      .then((review) => {
        if (!active || !review) return;
        setMyReview(review);
        setRating(review.rating);
        setComment(review.comment);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 404) {
          setMyReview(null);
          setRating(5);
          setComment("");
        } else {
          setMyReviewError(reason instanceof Error ? reason.message : "Unable to load your review.");
        }
      })
      .finally(() => {
        if (active) setMyReviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, user]);

  async function saveReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setMyReviewError("");
    try {
      const saved = await request<Review>(`/courses/${encodeURIComponent(slug)}/my-review/`, {
        method: "PUT",
        body: { rating, comment },
      });
      setMyReview(saved);
      setNotice("Your review was saved.");
      await reviewsResource.reload();
    } catch (reason) {
      setMyReviewError(reason instanceof Error ? reason.message : "Unable to save your review.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteReview() {
    if (!window.confirm("Delete your course review?")) return;
    setBusy(true);
    setNotice("");
    setMyReviewError("");
    try {
      await request<void>(`/courses/${encodeURIComponent(slug)}/my-review/`, { method: "DELETE" });
      setMyReview(null);
      setRating(5);
      setComment("");
      setNotice("Your review was removed.");
      await reviewsResource.reload();
    } catch (reason) {
      setMyReviewError(reason instanceof Error ? reason.message : "Unable to delete your review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5 border border-slate-200 bg-white p-6">
      <div><h2 className="font-heading text-xl font-bold text-slate-900">Learner reviews</h2><p className="mt-1 text-sm text-slate-600">Published feedback from enrolled learners.</p></div>
      <RequestNotice loading={reviewsResource.loading} error={reviewsResource.error} />
      {reviews.length ? <ul className="divide-y divide-slate-100">{reviews.map((review) => <li key={review.id} className="py-4">
        <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{review.user.name}</p><p className="mt-1 flex items-center gap-1 text-xs text-amber-700"><Star className="h-3.5 w-3.5 fill-current" />{review.rating} / 5 · {new Date(review.created_at).toLocaleDateString()}</p></div></div>
        {review.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p>}
        {review.reply && <div className="mt-3 border-l-2 border-emerald-300 bg-emerald-50/60 p-3"><p className="text-xs font-semibold text-emerald-900">Instructor response</p><p className="mt-1 text-sm text-slate-700">{review.reply}</p></div>}
      </li>)}</ul> : !reviewsResource.loading && !reviewsResource.error ? <p className="border border-dashed border-slate-200 p-4 text-sm text-slate-500">No published reviews yet.</p> : null}
      {user ? <div className="border-t border-slate-100 pt-5">
        <h3 className="font-heading text-lg font-bold text-slate-900">{myReview ? "Update your review" : "Write a review"}</h3>
        <p className="mt-1 text-xs text-slate-500">Reviews are available to learners with course progress. Updates are subject to moderation.</p>
        {myReviewError && <p role="alert" className="mt-3 text-sm text-rose-700">{myReviewError}</p>}
        {notice && <p role="status" className="mt-3 text-sm text-emerald-800">{notice}</p>}
        <RequestNotice loading={myReviewLoading} error="" />
        <form onSubmit={saveReview} className="mt-3 space-y-3">
          <label className="block text-sm font-medium text-slate-700">Rating
            <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-1 block h-10 border border-slate-200 bg-white px-3 text-sm">{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select>
          </label>
          <label className="block text-sm font-medium text-slate-700">Comment (optional)<textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={2000} rows={4} className="mt-1 w-full border border-slate-200 p-3 text-sm" /></label>
          <div className="flex flex-wrap gap-2"><button type="submit" disabled={busy || myReviewLoading} className="bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : myReview ? "Update review" : "Submit review"}</button>{myReview && <button type="button" disabled={busy} onClick={() => void deleteReview()} className="inline-flex items-center gap-1 border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-4 w-4" />Delete review</button>}</div>
        </form>
      </div> : <p className="border-t border-slate-100 pt-4 text-sm text-slate-600"><Link href="/login/student" className="font-semibold text-emerald-800 hover:underline">Sign in</Link> to write a review after making progress in this course.</p>}
    </section>
  );
}
