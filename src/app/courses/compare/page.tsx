"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type ComparedCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  level: string;
  display_price: string;
  rating_avg: string;
  rating_count: number;
  duration_minutes: number;
  requirements: string[];
  outcomes: string[];
  lessons: number;
  access: string;
};

function CourseComparison() {
  const searchParams = useSearchParams();
  const rawIds = searchParams.get("ids") ?? "";
  const values = rawIds.split(",").filter(Boolean);
  const ids = values.map((value) => Number(value));
  const valid = values.length >= 2 && values.length <= 4 && ids.every((id) => Number.isSafeInteger(id) && id > 0) && new Set(ids).size === ids.length;
  const resource = useApiResource<ComparedCourse[]>(valid ? `/courses/compare/?ids=${ids.join(",")}` : null, false, valid);

  return (
    <PublicLayout>
      <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-10 sm:px-8">
        <Link href="/courses" className="text-sm font-semibold text-emerald-800 hover:underline">← Course catalogue</Link>
        <h1 className="mt-4 font-heading text-3xl font-bold text-slate-900">Compare courses</h1>
        <p className="mt-2 text-sm text-slate-600">Compare two to four published courses by price, length, level, access, and learning outcomes.</p>
        {!valid && <p role="alert" className="mt-5 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Choose 2–4 different courses from the catalogue before opening comparison.</p>}
        <div className="mt-6"><RequestNotice loading={resource.loading} error={resource.error} /></div>
        {resource.data && <div className="mt-6 overflow-x-auto border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead><tr><th className="w-40 bg-slate-50 p-4 text-slate-600">Course</th>{resource.data.map((course) => <th key={course.id} className="min-w-64 border-l border-slate-100 p-4 align-top"><Link href={`/courses/${course.slug}`} className="block"><BackendImage src={course.thumbnail} alt={course.title} className="mb-3 h-32 w-full object-cover" /><span className="font-heading text-base font-bold text-slate-900 hover:text-emerald-800">{course.title}</span></Link><p className="mt-1 text-xs text-slate-500">{course.subtitle}</p></th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Price</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4 font-semibold text-slate-900">{course.display_price}</td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Level</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4 capitalize text-slate-700">{course.level}</td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Rating</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4 text-slate-700">{Number(course.rating_avg).toFixed(1)} ({course.rating_count})</td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Duration</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4 text-slate-700">{course.duration_minutes} minutes</td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Lessons / access</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4 text-slate-700">{course.lessons} lessons · {course.access}</td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Outcomes</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4"><ul className="space-y-2">{course.outcomes.map((item) => <li key={item} className="flex items-start gap-2 text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />{item}</li>)}{!course.outcomes.length && <li className="text-slate-400">Not specified</li>}</ul></td>)}</tr>
              <tr><th className="bg-slate-50 p-4 font-medium text-slate-600">Requirements</th>{resource.data.map((course) => <td key={course.id} className="border-l border-slate-100 p-4"><ul className="list-inside list-disc space-y-1 text-slate-700">{course.requirements.map((item) => <li key={item}>{item}</li>)}{!course.requirements.length && <li className="list-none text-slate-400">No prerequisites</li>}</ul></td>)}</tr>
            </tbody>
          </table>
          {!resource.loading && !resource.error && resource.data.length < 2 && <p className="p-5 text-sm text-slate-500">The selected published courses could not all be found.</p>}
        </div>}
      </main>
    </PublicLayout>
  );
}

export default function CompareCoursesPage() {
  return <Suspense fallback={<main className="min-h-screen bg-slate-50" />}><CourseComparison /></Suspense>;
}
