"use client";

import Link from "next/link";
import { BookOpen, Clock3, Star } from "lucide-react";
import { courseImages } from "@/lib/data";
import { resolveMediaUrl } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type FeaturedCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  category: { name: string } | null;
  display_price: string;
  rating_avg: string;
  rating_count: number;
  duration_minutes: number;
  is_featured: boolean;
};

function fallbackImage(category: string | undefined) {
  const name = category?.toLowerCase() ?? "";
  if (name.includes("auto")) return courseImages.autocad;
  if (name.includes("sketch")) return courseImages.sketchup;
  if (name.includes("render")) return courseImages.rendering;
  if (name.includes("ai")) return courseImages.ai;
  return courseImages.classroom;
}

export function FeaturedCourses() {
  const { data, loading, error } = useApiResource<FeaturedCourse[]>(
    "/courses/collections/featured/?limit=5",
    false,
  );
  const courses = data ?? [];

  return (
    <>
      <div className="mt-4"><RequestNotice loading={loading} error={error} /></div>
      {courses.length === 0 && !loading && !error ? (
        <p className="mt-6 text-sm text-slate-500">Featured courses will appear here when published.</p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 xl:[&>*:nth-child(n+4)]:hidden 2xl:[&>*:nth-child(n+4)]:block">
          {courses.map((course) => (
            <div key={course.id} className="group flex flex-col overflow-hidden rounded-none border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative">
                <img src={resolveMediaUrl(course.thumbnail) || fallbackImage(course.category?.name)} alt={course.title} className="h-40 w-full object-cover" />
                {course.is_featured && <span className="absolute left-3 top-3 rounded-none bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 shadow-sm">Featured</span>}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs font-semibold text-emerald-700">{course.category?.name ?? "Course"}</p>
                <h3 className="mt-1 font-heading text-sm font-semibold leading-snug text-slate-900 line-clamp-2">{course.title}</h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{course.subtitle}</p>
                <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{course.duration_minutes ? `${Math.floor(course.duration_minutes / 60)}h` : "Duration not set"}</span>
                  <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />Self-paced</span>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold text-slate-800">{Number(course.rating_avg).toFixed(1)}</span>
                  <span className="text-slate-400">({course.rating_count})</span>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Link href={`/courses/${course.slug}`} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Learn More →</Link>
                  <span className="font-heading text-sm font-bold text-slate-900">₹{course.display_price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
