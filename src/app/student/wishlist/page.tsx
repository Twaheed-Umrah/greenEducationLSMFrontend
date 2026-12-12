"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { BackendImage } from "@/components/BackendImage";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type WishlistedCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  level: string;
  display_price: string;
  rating_avg: string;
  rating_count: number;
};

export default function StudentWishlistPage() {
  const resource = useApiResource<Page<WishlistedCourse> | WishlistedCourse[]>("/wishlist/");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const courses = listResults(resource.data ?? []);

  async function remove(course: WishlistedCourse) {
    setBusyId(course.id);
    setActionError("");
    try {
      await request(`/wishlist/${course.id}/`, { method: "DELETE" });
      await resource.reload();
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Unable to remove this course from your wishlist.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Saved for later</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">My wishlist</h1><p className="mt-1 text-slate-600">Keep track of courses you may want to study.</p></header>
      <RequestNotice loading={resource.loading} error={resource.error} />
      {actionError && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
      {courses.length ? <div className="grid gap-4 md:grid-cols-2">{courses.map((course) => <article key={course.id} className="flex flex-col overflow-hidden border border-slate-200 bg-white sm:flex-row">
        <BackendImage src={course.thumbnail} alt={course.title} className="h-40 w-full object-cover sm:h-auto sm:w-40" />
        <div className="flex flex-1 flex-col p-4"><span className="text-xs font-semibold uppercase text-emerald-800">{course.level}</span><h2 className="mt-1 font-heading text-lg font-bold text-slate-900">{course.title}</h2><p className="mt-1 line-clamp-2 text-sm text-slate-500">{course.subtitle}</p><p className="mt-3 text-sm font-semibold text-slate-900">{course.display_price}</p><div className="mt-auto flex items-center justify-between gap-2 pt-4"><Link href={`/courses/${course.slug}`} className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800">View course</Link><button type="button" disabled={busyId === course.id} onClick={() => void remove(course)} className="inline-flex items-center gap-1 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" />Remove</button></div></div>
      </article>)}</div> : !resource.loading && !resource.error ? <div className="border border-dashed border-slate-300 bg-white p-10 text-center"><Heart className="mx-auto h-8 w-8 text-emerald-700" /><p className="mt-3 font-semibold text-slate-800">Your wishlist is empty</p><p className="mt-1 text-sm text-slate-500">Save courses from the catalogue to find them here.</p><Link href="/courses" className="mt-4 inline-flex bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Explore courses</Link></div> : null}
    </div>
  );
}
