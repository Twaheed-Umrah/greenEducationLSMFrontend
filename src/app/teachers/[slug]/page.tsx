"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, BookOpen, Clock3, Globe, Star } from "lucide-react";
import { resolveMediaUrl, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type TeacherCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: string | null;
  level: string;
  duration_minutes: number;
  rating_avg: string;
  rating_count: number;
  price: string;
  discount_price: string | null;
};

type PublicTeacher = {
  slug: string;
  name: string;
  avatar: string | null;
  headline: string;
  bio: string;
  expertise: string[];
  experience_years: number;
  website: string;
  social_links: Record<string, string>;
  courses: TeacherCourse[] | Page<TeacherCourse>;
};

export default function PublicTeacherPage() {
  const params = useParams<{ slug: string }>();
  const resource = useApiResource<PublicTeacher>(`/teachers/${encodeURIComponent(params.slug)}/`, false);
  const teacher = resource.data;
  const courses = Array.isArray(teacher?.courses) ? teacher.courses : teacher?.courses.results ?? [];

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="bg-emerald-950 px-4 py-14 text-white sm:px-8">
        <div className="mx-auto max-w-6xl"><Link href="/courses" className="text-sm text-emerald-200 hover:text-white">← Browse courses</Link><RequestNotice loading={resource.loading} error={resource.error} />
          {teacher && <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center">
            {teacher.avatar ? <img src={resolveMediaUrl(teacher.avatar) ?? ""} alt="" className="h-28 w-28 rounded-full object-cover" /> : <div className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-700 text-3xl font-bold">{teacher.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>}
            <div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-300">Instructor</p><h1 className="mt-1 font-heading text-3xl font-bold">{teacher.name}</h1>{teacher.headline && <p className="mt-2 text-emerald-100">{teacher.headline}</p>}<p className="mt-3 flex items-center gap-2 text-sm text-emerald-100"><Award className="h-4 w-4" />{teacher.experience_years} years of experience</p></div>
          </div>}
        </div>
      </section>

      {teacher && <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section className="border border-slate-200 bg-white p-6"><h2 className="font-heading text-xl font-bold text-slate-900">About {teacher.name}</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{teacher.bio || "This instructor has not added a biography yet."}</p>{teacher.expertise.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{teacher.expertise.map((item) => <span key={item} className="bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{item}</span>)}</div>}</section>
          <section><div className="mb-4 flex items-end justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Learning with {teacher.name}</p><h2 className="font-heading text-2xl font-bold text-slate-900">Published courses</h2></div><span className="text-sm text-slate-500">{courses.length} courses</span></div>
            {courses.length ? <div className="grid gap-4 sm:grid-cols-2">{courses.map((course) => <Link key={course.id} href={`/courses/${course.slug}`} className="overflow-hidden border border-slate-200 bg-white transition hover:border-emerald-300 hover:shadow-md">
              {course.thumbnail ? <img src={resolveMediaUrl(course.thumbnail) ?? ""} alt="" className="h-44 w-full object-cover" /> : <div className="flex h-44 items-center justify-center bg-emerald-50"><BookOpen className="h-10 w-10 text-emerald-700" /></div>}
              <div className="p-4"><span className="text-xs font-semibold uppercase text-emerald-800">{course.level}</span><h3 className="mt-1 font-heading text-lg font-bold text-slate-900">{course.title}</h3><p className="mt-1 text-sm text-slate-500">{course.subtitle}</p><div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{course.duration_minutes} min</span><span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{Number(course.rating_avg).toFixed(1)} ({course.rating_count})</span></div><p className="mt-3 font-semibold text-slate-900">{course.discount_price ?? course.price}</p></div>
            </Link>)}</div> : <p className="border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No published courses are available yet.</p>}
          </section>
        </div>
        <aside className="h-fit space-y-4 border border-slate-200 bg-white p-5"><h2 className="font-heading text-lg font-bold text-slate-900">Connect</h2>{teacher.website && <a href={teacher.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-medium text-emerald-800 hover:underline"><Globe className="h-4 w-4" />Website</a>}{Object.entries(teacher.social_links).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer" className="block text-sm font-medium capitalize text-emerald-800 hover:underline">{label}</a>)}{!teacher.website && !Object.keys(teacher.social_links).length && <p className="text-sm text-slate-500">No public links provided.</p>}</aside>
      </div>}
    </main>
  );
}
