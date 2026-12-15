"use client";

import Link from "next/link";
import { Users, Video, FileText, ClipboardCheck, ExternalLink } from "lucide-react";
import { listResults, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type TeacherCourse = {
  id: number;
  slug: string;
  title: string;
  level: string;
  status: string;
  enrolled_count: number;
  rating_avg: string;
  thumbnail: string | null;
};

const badge = (s: string) =>
  s === "published"
    ? "bg-emerald-50 text-emerald-700"
    : s === "draft"
      ? "bg-slate-100 text-slate-600"
      : s === "rejected"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-700";

export default function TeacherCoursesPage() {
  const { data, loading, error } = useApiResource<Page<TeacherCourse> | TeacherCourse[]>("/teacher/courses/");
  const courses = listResults(data ?? []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">Assigned Courses</h1>
        <p className="mt-1 text-slate-600">View courses assigned to you by administration and manage classes, students, and assessments.</p>
      </div>

      <RequestNotice loading={loading} error={error} />

      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Course</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Students</th>
                <th className="px-5 py-3 font-medium">Rating</th>
                <th className="px-5 py-3 font-medium text-right">Quick Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <BackendImage src={c.thumbnail} alt={c.title} className="h-12 w-16 rounded-none object-cover" />
                      <div>
                        <p className="font-medium text-slate-900">{c.title}</p>
                        <p className="text-xs capitalize text-slate-500">{c.level}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-none px-2.5 py-1 text-xs font-semibold capitalize ${badge(c.status)}`}>
                      {c.status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-700">{c.enrolled_count}</td>
                  <td className="px-5 py-4 text-slate-700">{c.rating_avg}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link href={`/courses/${c.slug}`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="View course page">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <Link href="/teacher/students" className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Students">
                        <Users className="h-4 w-4" />
                      </Link>
                      <Link href="/teacher/live-classes" className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Live classes">
                        <Video className="h-4 w-4" />
                      </Link>
                      <Link href="/teacher/assignments" className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Assignments">
                        <FileText className="h-4 w-4" />
                      </Link>
                      <Link href="/teacher/quizzes" className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Quizzes">
                        <ClipboardCheck className="h-4 w-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {courses.length === 0 && !loading && !error && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No courses are assigned to your account yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
