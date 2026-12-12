"use client";

import Link from "next/link";
import { useState } from "react";
import { PlusCircle, Edit, Send, Copy, Trash2, History, CircleHelp, Globe2, Users } from "lucide-react";
import { listResults, request, type Page } from "@/lib/api";
import { BackendImage } from "@/components/BackendImage";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type TeacherCourse = {
  id: number;
  slug: string;
  title: string;
  level: string;
  status: string;
  price: string;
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
  const { data, loading, error, reload } = useApiResource<Page<TeacherCourse> | TeacherCourse[]>("/teacher/courses/");
  const courses = listResults(data ?? []);
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  async function runAction(courseId: number, action: "submit" | "unpublish" | "duplicate") {
    setNotice("");
    setBusyId(courseId);
    try {
      await request(`/teacher/courses/${courseId}/actions/${action}/`, { method: "POST", body: {} });
      setNotice(`Course ${action} succeeded.`);
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : `Unable to ${action} course.`);
    } finally {
      setBusyId(null);
    }
  }

  async function removeCourse(courseId: number) {
    setNotice("");
    setBusyId(courseId);
    try {
      await request(`/teacher/courses/${courseId}/`, { method: "DELETE" });
      setNotice("Course deleted.");
      await reload();
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to delete course.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">My Courses</h1>
          <p className="mt-1 text-slate-600">Create, manage, upload lessons/PDFs, and submit your courses for review.</p>
        </div>
        <Link href="/teacher/courses/create" className="inline-flex items-center gap-2 rounded-none bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
          <PlusCircle className="h-4 w-4" /> Create New Course
        </Link>
      </div>

      {notice && <p role="status" className="text-sm text-blue-700">{notice}</p>}
      <RequestNotice loading={loading} error={error} />

      <div className="overflow-hidden rounded-none border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Course</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Students</th>
                <th className="px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3 font-medium">Rating</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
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
                  <td className="px-5 py-4 text-slate-700">₹{c.price}</td>
                  <td className="px-5 py-4 text-slate-700">{c.rating_avg}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link href={`/teacher/courses/create?id=${c.id}`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Edit & Upload Content">
                        <Edit className="h-4 w-4" />
                      </Link>
                      <Link href={`/teacher/courses/${c.id}/versions`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Version history" aria-label={`Version history for ${c.title}`}>
                        <History className="h-4 w-4" />
                      </Link>
                      <Link href={`/teacher/courses/${c.id}/faqs`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Manage FAQs" aria-label={`Manage FAQs for ${c.title}`}>
                        <CircleHelp className="h-4 w-4" />
                      </Link>
                      <Link href={`/teacher/courses/${c.id}/regional-prices`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Regional prices" aria-label={`Regional prices for ${c.title}`}>
                        <Globe2 className="h-4 w-4" />
                      </Link>
                      <Link href={`/teacher/courses/${c.id}/staff`} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Manage course staff" aria-label={`Manage course staff for ${c.title}`}>
                        <Users className="h-4 w-4" />
                      </Link>
                      {(c.status === "draft" || c.status === "rejected") && (
                        <button type="button" disabled={busyId === c.id} onClick={() => void runAction(c.id, "submit")} className="rounded-none p-2 text-blue-600 hover:bg-blue-50 disabled:opacity-50" title="Submit for Review">
                          <Send className="h-4 w-4" />
                        </button>
                      )}
                      <button type="button" disabled={busyId === c.id} onClick={() => void runAction(c.id, "duplicate")} className="rounded-none p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50" title="Duplicate">
                        <Copy className="h-4 w-4" />
                      </button>
                      <button type="button" disabled={busyId === c.id} onClick={() => void removeCourse(c.id)} className="rounded-none p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !error && courses.length === 0 && (
          <p className="p-6 text-sm text-slate-500">You have not created any courses yet.</p>
        )}
      </div>
    </div>
  );
}
