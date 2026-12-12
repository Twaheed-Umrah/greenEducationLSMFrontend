"use client";

import { useState } from "react";
import { listResults, request, type Page } from "@/lib/api";
import { RequestNotice, useApiResource } from "@/lib/useApiResource";

type Course = { id: number; title: string; status: string };
type ContentReport = { id: number; status: "open" | "dismissed" | "actioned"; reason: string; details: string; created_at: string; reporter: string; target: { type: "discussion" | "reply"; id: number; body: string; is_hidden: boolean; author: string; discussion: number } };
type Status = "open" | "dismissed" | "actioned";
export default function TeacherCommunityReportsPage() {
  const coursesResource = useApiResource<Page<Course> | Course[]>("/teacher/courses/");
  const courses = listResults(coursesResource.data ?? []);
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState<Status>("open");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resource = useApiResource<Page<ContentReport> | ContentReport[]>(courseId ? `/learn/courses/${courseId}/reports/?status=${status}&page=${page}` : null, true, Boolean(courseId));
  const reports = listResults(resource.data ?? []);
  const pageInfo = resource.data && !Array.isArray(resource.data) ? resource.data : null;
  async function resolve(item: ContentReport, decision: "dismiss" | "hide") {
    const verb = decision === "hide" ? "hide the reported content and action open reports against it" : "dismiss this report";
    if (!window.confirm(`Are you sure you want to ${verb}?`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try {
      await request<ContentReport>(`/learn/reports/${item.id}/resolve/`, { method: "POST", body: { decision } });
      setNotice(decision === "hide" ? "Content hidden and report actioned." : "Report dismissed.");
      await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to resolve report."); }
    finally { setBusyId(null); }
  }
  async function restoreTarget(item: ContentReport) {
    const path = item.target.type === "discussion" ? `/learn/discussions/${item.target.id}/restore/` : `/learn/replies/${item.target.id}/restore/`;
    setBusyId(item.id); setError(""); setNotice("");
    try {
      await request(path, { method: "POST" });
      setNotice("Reported content restored. Report history is unchanged.");
      await resource.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to restore content."); }
    finally { setBusyId(null); }
  }
  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Teaching · moderation</p><h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">Community reports</h1><p className="mt-1 text-slate-600">Review learner flags for courses you manage. Dismissing preserves content; hiding removes content and actions open reports.</p></header>
      {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{notice && <p role="status" className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium text-slate-700">Course<select value={courseId} onChange={(event) => { setCourseId(event.target.value); setPage(1); setNotice(""); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="">Select a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title} ({course.status})</option>)}</select></label><label className="text-sm font-medium text-slate-700">Report status<select value={status} onChange={(event) => { setStatus(event.target.value as Status); setPage(1); }} className="mt-1 h-10 w-full border border-slate-200 bg-white px-3"><option value="open">Open</option><option value="dismissed">Dismissed</option><option value="actioned">Actioned</option></select></label></div>
      <RequestNotice loading={coursesResource.loading} error={coursesResource.error} />
      {courseId && <section className="space-y-3"><RequestNotice loading={resource.loading} error={resource.error} />{reports.map((item) => <article key={item.id} className="space-y-3 border border-slate-200 bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold capitalize text-slate-900">{item.reason.replaceAll("_", " ")} · {item.target.type} #{item.target.id}</h2><p className="text-xs text-slate-500">Reported by {item.reporter} · {new Date(item.created_at).toLocaleString()} · {item.status}</p></div><span className="text-xs text-slate-500">Report #{item.id}</span></div>{item.details && <p className="text-sm text-slate-600">Details: {item.details}</p>}<blockquote className="border-l-2 border-amber-300 pl-3 text-sm text-slate-700">{item.target.body}</blockquote><p className="text-xs text-slate-500">Content author: {item.target.author} · {item.target.is_hidden ? "hidden" : "visible"} · discussion #{item.target.discussion}</p>{item.status === "open" && <div className="flex flex-wrap gap-2"><button type="button" disabled={busyId === item.id} onClick={() => void resolve(item, "dismiss")} className="border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Dismiss report</button><button type="button" disabled={busyId === item.id} onClick={() => void resolve(item, "hide")} className="bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Hide content &amp; action open reports</button></div>}{item.target.is_hidden && <button type="button" disabled={busyId === item.id} onClick={() => void restoreTarget(item)} className="border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-40">Restore content</button>}</article>)}{reports.length === 0 && !resource.loading && !resource.error && <p className="border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">No {status} reports for this course.</p>}{pageInfo && (pageInfo.previous || pageInfo.next) && <div className="flex items-center justify-between border border-slate-200 bg-white p-3"><button type="button" disabled={!pageInfo.previous || resource.loading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Previous</button><span className="text-sm text-slate-500">{pageInfo.count} reports · page {page}</span><button type="button" disabled={!pageInfo.next || resource.loading} onClick={() => setPage((value) => value + 1)} className="border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next</button></div>}</section>}
    </div>
  );
}
